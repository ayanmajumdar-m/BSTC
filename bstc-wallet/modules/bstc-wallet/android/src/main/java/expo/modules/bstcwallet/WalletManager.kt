package expo.modules.bstcwallet

import com.google.protobuf.ByteString
import java.math.BigInteger
import wallet.core.java.AnySigner
import wallet.core.jni.CoinType
import wallet.core.jni.HDWallet
import wallet.core.jni.proto.Common
import wallet.core.jni.proto.Ethereum

internal class WalletManager(
  private val storage: WalletStorage,
  private val loadCoreLibrary: () -> Unit = { System.loadLibrary("TrustWalletCore") },
) {
  private val walletLock = Any()
  private var wallet: HDWallet? = null
  private var walletCoreLoaded = false
  private var initialized = false
  private var initializationFailed = false
  private var isLocked = false

  val isInitialized: Boolean
    get() = synchronized(walletLock) { initialized }

  val isRestored: Boolean
    get() = synchronized(walletLock) { wallet != null }

  val hasError: Boolean
    get() = synchronized(walletLock) { initializationFailed }

  val locked: Boolean
    get() = synchronized(walletLock) { isLocked }

  fun initialize() {
    synchronized(walletLock) {
      if (initialized) return
      try {
        val mnemonic = storage.readMnemonic()
        if (mnemonic == null) {
          initialized = true
          initializationFailed = false
          return
        }
        ensureWalletCoreLoaded()
        wallet = HDWallet(mnemonic, "")
        initialized = true
        initializationFailed = false
      } catch (_: Throwable) {
        initializationFailed = true
        // Do not mark initialized = true on transient failure so retries are possible
      }
    }
  }

  fun createWallet(): Map<String, String> {
    synchronized(walletLock) {
      try {
        ensureWalletCoreLoaded()

        val newWallet = HDWallet(128, "")
        val address = newWallet.getAddressForCoin(CoinType.ETHEREUM)
        check(address.isNotBlank()) { "Trust Wallet Core returned an empty Ethereum address." }

        storage.saveMnemonic(newWallet.mnemonic())
        wallet = newWallet
        initialized = true
        initializationFailed = false
        isLocked = false
        return mapOf(
          "address" to address,
          "chain" to "ethereum",
        )
      } catch (error: Exception) {
        throw IllegalStateException("Unable to create wallet.", error)
      } catch (error: LinkageError) {
        throw IllegalStateException("Trust Wallet Core could not be loaded.", error)
      }
    }
  }

  fun importWallet(mnemonic: String): Map<String, String> {
    synchronized(walletLock) {
      try {
        val trimmed = mnemonic.trim()
        val words = trimmed.split("\\s+".toRegex())
        require(words.size == 12 || words.size == 24) { "Invalid recovery phrase word count." }

        ensureWalletCoreLoaded()
        val importedWallet = HDWallet(trimmed, "")
        val address = importedWallet.getAddressForCoin(CoinType.ETHEREUM)
        check(address.isNotBlank()) { "Trust Wallet Core returned an empty Ethereum address." }

        storage.saveMnemonic(trimmed)
        wallet = importedWallet
        initialized = true
        initializationFailed = false
        isLocked = false
        return mapOf(
          "address" to address,
          "chain" to "ethereum",
        )
      } catch (error: Exception) {
        throw IllegalStateException("Unable to import wallet: ${error.message}", error)
      } catch (error: LinkageError) {
        throw IllegalStateException("Trust Wallet Core could not be loaded.", error)
      }
    }
  }

  fun getRecoveryPhrase(): List<String> {
    synchronized(walletLock) {
      initialize()
      if (initializationFailed) {
        throw IllegalStateException("Unable to restore wallet.")
      }
      val activeWallet = wallet
        ?: throw IllegalStateException("Create a wallet before requesting its recovery phrase.")
      return activeWallet.mnemonic().trim().split("\\s+".toRegex())
    }
  }

  fun lockWallet() {
    synchronized(walletLock) {
      isLocked = true
    }
  }

  fun unlockWallet() {
    synchronized(walletLock) {
      isLocked = false
    }
  }

  fun getStatus(): Map<String, Boolean> {
    synchronized(walletLock) {
      initialize()
      return mapOf(
        "initialized" to initialized,
        "created" to (wallet != null),
        "error" to initializationFailed,
        "locked" to isLocked,
      )
    }
  }

  fun getAddress(): String {
    synchronized(walletLock) {
      initialize()
      if (initializationFailed) {
        throw IllegalStateException("Unable to restore wallet.")
      }
      if (isLocked) {
        throw IllegalStateException("Wallet is locked.")
      }
      val activeWallet = wallet
        ?: throw IllegalStateException("Create a wallet before requesting its address.")

      try {
        val address = activeWallet.getAddressForCoin(CoinType.ETHEREUM)
        check(address.isNotBlank()) { "Trust Wallet Core returned an empty Ethereum address." }
        return address
      } catch (error: Exception) {
        throw IllegalStateException("Unable to retrieve the Ethereum address.", error)
      } catch (error: LinkageError) {
        throw IllegalStateException("Trust Wallet Core could not be loaded.", error)
      }
    }
  }

  fun signTransaction(params: Map<String, Any?>): Map<String, Any> {
    synchronized(walletLock) {
      initialize()
      if (initializationFailed) {
        throw IllegalStateException("Unable to restore wallet.")
      }
      if (isLocked) {
        throw IllegalStateException("Wallet is locked. Unlock before signing transactions.")
      }
      val activeWallet = wallet
        ?: throw IllegalStateException("Create a wallet before signing transactions.")

      ensureWalletCoreLoaded()

      val activeAddress = activeWallet.getAddressForCoin(CoinType.ETHEREUM)
      val expectedSender = params["expectedSender"] as? String
      if (!expectedSender.isNullOrBlank()) {
        require(expectedSender.equals(activeAddress, ignoreCase = true)) {
          "Signing wallet address ($activeAddress) does not match expected sender ($expectedSender)."
        }
      }

      val to = params["to"] as? String
        ?: throw IllegalArgumentException("Missing or invalid recipient address ('to').")
      require(to.matches(Regex("^0x[0-9a-fA-F]{40}$"))) {
        "Invalid recipient Ethereum address format: $to"
      }

      val chainId = when (val c = params["chainId"]) {
        is Number -> c.toLong()
        is String -> c.toLongOrNull() ?: throw IllegalArgumentException("Invalid chainId format: $c")
        else -> throw IllegalArgumentException("Missing or invalid chainId.")
      }
      require(chainId > 0) { "Chain ID must be greater than 0: $chainId" }

      val nonce = when (val n = params["nonce"]) {
        is Number -> n.toLong()
        is String -> n.toLongOrNull() ?: throw IllegalArgumentException("Invalid nonce format: $n")
        else -> throw IllegalArgumentException("Missing or invalid nonce.")
      }
      require(nonce >= 0) { "Nonce must be non-negative: $nonce" }

      val amountWeiStr = params["amountWei"] as? String
        ?: throw IllegalArgumentException("Missing or invalid amount in wei ('amountWei').")
      val amountBigInt = try {
        BigInteger(amountWeiStr)
      } catch (e: Exception) {
        throw IllegalArgumentException("Invalid amountWei format: $amountWeiStr", e)
      }
      require(amountBigInt >= BigInteger.ZERO) { "Amount in wei cannot be negative: $amountWeiStr" }

      val gasLimitStr = (params["gasLimit"] as? String)
        ?: (params["gasLimit"] as? Number)?.toString()
        ?: "21000"
      val gasLimitBigInt = try {
        BigInteger(gasLimitStr)
      } catch (e: Exception) {
        throw IllegalArgumentException("Invalid gasLimit format: $gasLimitStr", e)
      }
      require(gasLimitBigInt > BigInteger.ZERO) { "Gas limit must be greater than 0: $gasLimitStr" }

      val maxFeePerGasStr = params["maxFeePerGas"] as? String
        ?: throw IllegalArgumentException("Missing or invalid maxFeePerGas.")
      val maxFeePerGasBigInt = try {
        BigInteger(maxFeePerGasStr)
      } catch (e: Exception) {
        throw IllegalArgumentException("Invalid maxFeePerGas format: $maxFeePerGasStr", e)
      }
      require(maxFeePerGasBigInt > BigInteger.ZERO) { "maxFeePerGas must be greater than 0" }

      val maxPriorityFeePerGasStr = params["maxPriorityFeePerGas"] as? String
        ?: throw IllegalArgumentException("Missing or invalid maxPriorityFeePerGas.")
      val maxPriorityFeePerGasBigInt = try {
        BigInteger(maxPriorityFeePerGasStr)
      } catch (e: Exception) {
        throw IllegalArgumentException("Invalid maxPriorityFeePerGas format: $maxPriorityFeePerGasStr", e)
      }
      require(maxPriorityFeePerGasBigInt >= BigInteger.ZERO) { "maxPriorityFeePerGas cannot be negative" }

      val dataHex = (params["data"] as? String)?.removePrefix("0x") ?: ""
      val dataBytes = if (dataHex.isNotEmpty()) {
        val cleanHex = if (dataHex.length % 2 != 0) "0$dataHex" else dataHex
        ByteString.copyFrom(cleanHex.chunked(2).map { it.toInt(16).toByte() }.toByteArray())
      } else {
        ByteString.EMPTY
      }

      fun toUnsignedByteString(value: BigInteger): ByteString {
        val raw = value.toByteArray()
        val bytes = if (raw.size > 1 && raw[0] == 0.toByte()) {
          raw.copyOfRange(1, raw.size)
        } else {
          raw
        }
        return ByteString.copyFrom(bytes)
      }

      val transfer = Ethereum.Transaction.Transfer.newBuilder()
        .setAmount(toUnsignedByteString(amountBigInt))
        .setData(dataBytes)
        .build()

      val transaction = Ethereum.Transaction.newBuilder()
        .setTransfer(transfer)
        .build()

      val privateKey = activeWallet.getKeyForCoin(CoinType.ETHEREUM)

      val signingInput = Ethereum.SigningInput.newBuilder()
        .setChainId(toUnsignedByteString(BigInteger.valueOf(chainId)))
        .setNonce(toUnsignedByteString(BigInteger.valueOf(nonce)))
        .setToAddress(to)
        .setGasLimit(toUnsignedByteString(gasLimitBigInt))
        .setMaxFeePerGas(toUnsignedByteString(maxFeePerGasBigInt))
        .setMaxInclusionFeePerGas(toUnsignedByteString(maxPriorityFeePerGasBigInt))
        .setTxMode(Ethereum.TransactionMode.Enveloped)
        .setPrivateKey(ByteString.copyFrom(privateKey.data()))
        .setTransaction(transaction)
        .build()

      val outputBytes = AnySigner.nativeSign(signingInput.toByteArray(), CoinType.ETHEREUM.value())
      val output = Ethereum.SigningOutput.parseFrom(outputBytes)

      if (output.error != Common.SigningError.OK) {
        val err = if (output.errorMessage.isNotBlank()) output.errorMessage else output.error.name
        throw IllegalStateException("Transaction signing failed: $err")
      }

      val encoded = output.encoded.toByteArray()
      check(encoded.isNotEmpty()) { "Trust Wallet Core produced empty transaction encoding." }
      val signedTxHex = "0x" + encoded.joinToString("") { "%02x".format(it) }

      return mapOf(
        "signedTransaction" to signedTxHex,
        "sender" to activeAddress,
        "chainId" to chainId,
      )
    }
  }

  private fun ensureWalletCoreLoaded() {
    if (!walletCoreLoaded) {
      loadCoreLibrary()
      walletCoreLoaded = true
    }
  }
}
