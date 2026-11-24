package expo.modules.bstcwallet

import androidx.test.ext.junit.runners.AndroidJUnit4
import com.google.protobuf.ByteString
import java.math.BigInteger
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import wallet.core.java.AnySigner
import wallet.core.jni.CoinType
import wallet.core.jni.HDWallet
import wallet.core.jni.proto.Common
import wallet.core.jni.proto.Ethereum

@RunWith(AndroidJUnit4::class)
class BstcWalletCoreInstrumentedTest {
  @Test
  fun generatesEthereumAddressOnDevice() {
    System.loadLibrary("TrustWalletCore")

    val wallet = HDWallet(128, "")
    val address = wallet.getAddressForCoin(CoinType.ETHEREUM)

    assertTrue(
      "Expected a checksummed Ethereum address",
      address.matches(Regex("^0x[0-9a-fA-F]{40}$")),
    )
  }

  @Test
  fun signsEip1559TransferTransaction() {
    System.loadLibrary("TrustWalletCore")

    val mnemonic = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"
    val wallet = HDWallet(mnemonic, "")
    val privateKey = wallet.getKeyForCoin(CoinType.ETHEREUM)
    val senderAddress = wallet.getAddressForCoin(CoinType.ETHEREUM)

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
      .setAmount(toUnsignedByteString(BigInteger("1000000000000000000"))) // 1 ETH in wei
      .setData(ByteString.EMPTY)
      .build()

    val transaction = Ethereum.Transaction.newBuilder()
      .setTransfer(transfer)
      .build()

    val recipient = "0x742d35Cc6634C0532925a3b844Bc454e4438f44e"
    val chainId = 11155111L // Sepolia
    val nonce = 0L
    val gasLimit = BigInteger.valueOf(21000L)
    val maxFeePerGas = BigInteger("20000000000") // 20 gwei
    val maxPriorityFeePerGas = BigInteger("1000000000") // 1 gwei

    val signingInput = Ethereum.SigningInput.newBuilder()
      .setChainId(toUnsignedByteString(BigInteger.valueOf(chainId)))
      .setNonce(toUnsignedByteString(BigInteger.valueOf(nonce)))
      .setToAddress(recipient)
      .setGasLimit(toUnsignedByteString(gasLimit))
      .setMaxFeePerGas(toUnsignedByteString(maxFeePerGas))
      .setMaxInclusionFeePerGas(toUnsignedByteString(maxPriorityFeePerGas))
      .setTxMode(Ethereum.TransactionMode.Enveloped)
      .setPrivateKey(ByteString.copyFrom(privateKey.data()))
      .setTransaction(transaction)
      .build()

    val outputBytes = AnySigner.nativeSign(signingInput.toByteArray(), CoinType.ETHEREUM.value())
    val output = Ethereum.SigningOutput.parseFrom(outputBytes)

    assertEquals("Expected SigningError.OK", Common.SigningError.OK, output.error)
    assertFalse("Output encoded transaction should not be empty", output.encoded.isEmpty)

    val encodedBytes = output.encoded.toByteArray()
    val hex = "0x" + encodedBytes.joinToString("") { "%02x".format(it) }
    // EIP-1559 enveloped transaction hex starts with 0x02
    assertTrue("EIP-1559 transaction must start with 0x02", hex.startsWith("0x02"))
  }

  @Test
  fun signsEip1559Erc20TransferTransaction() {
    System.loadLibrary("TrustWalletCore")

    val mnemonic = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"
    val wallet = HDWallet(mnemonic, "")
    val privateKey = wallet.getKeyForCoin(CoinType.ETHEREUM)

    fun toUnsignedByteString(value: BigInteger): ByteString {
      val raw = value.toByteArray()
      val bytes = if (raw.size > 1 && raw[0] == 0.toByte()) {
        raw.copyOfRange(1, raw.size)
      } else {
        raw
      }
      return ByteString.copyFrom(bytes)
    }

    // ERC-20 transfer(address recipient, uint256 amount) calldata for 1.5 USDC (1500000)
    // 0xa9059cbb + 32-byte recipient + 32-byte amount
    val calldataHex = "a9059cbb" +
      "000000000000000000000000742d35cc6634c0532925a3b844bc454e4438f44e" +
      "000000000000000000000000000000000000000000000000000000000016e360"
    val dataBytes = ByteString.copyFrom(calldataHex.chunked(2).map { it.toInt(16).toByte() }.toByteArray())

    val transfer = Ethereum.Transaction.Transfer.newBuilder()
      .setAmount(toUnsignedByteString(BigInteger.ZERO)) // 0 ETH sent
      .setData(dataBytes)
      .build()

    val transaction = Ethereum.Transaction.newBuilder()
      .setTransfer(transfer)
      .build()

    val tokenContract = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238" // Sepolia USDC
    val chainId = 11155111L
    val nonce = 1L
    val gasLimit = BigInteger.valueOf(65000L)
    val maxFeePerGas = BigInteger("25000000000") // 25 gwei
    val maxPriorityFeePerGas = BigInteger("1500000000") // 1.5 gwei

    val signingInput = Ethereum.SigningInput.newBuilder()
      .setChainId(toUnsignedByteString(BigInteger.valueOf(chainId)))
      .setNonce(toUnsignedByteString(BigInteger.valueOf(nonce)))
      .setToAddress(tokenContract)
      .setGasLimit(toUnsignedByteString(gasLimit))
      .setMaxFeePerGas(toUnsignedByteString(maxFeePerGas))
      .setMaxInclusionFeePerGas(toUnsignedByteString(maxPriorityFeePerGas))
      .setTxMode(Ethereum.TransactionMode.Enveloped)
      .setPrivateKey(ByteString.copyFrom(privateKey.data()))
      .setTransaction(transaction)
      .build()

    val outputBytes = AnySigner.nativeSign(signingInput.toByteArray(), CoinType.ETHEREUM.value())
    val output = Ethereum.SigningOutput.parseFrom(outputBytes)

    assertEquals("Expected SigningError.OK", Common.SigningError.OK, output.error)
    assertFalse("Output encoded transaction should not be empty", output.encoded.isEmpty)

    val encodedBytes = output.encoded.toByteArray()
    val hex = "0x" + encodedBytes.joinToString("") { "%02x".format(it) }
    assertTrue("EIP-1559 ERC-20 transaction must start with 0x02", hex.startsWith("0x02"))
  }
}

