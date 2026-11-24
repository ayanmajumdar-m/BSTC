package expo.modules.bstcwallet

import android.content.Context
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import wallet.core.jni.CoinType
import wallet.core.jni.HDWallet
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

@RunWith(AndroidJUnit4::class)
class WalletManagerInstrumentedTest {
  companion object {
    init {
      System.loadLibrary("TrustWalletCore")
    }
  }

  private val context: Context =
    InstrumentationRegistry.getInstrumentation().targetContext.applicationContext

  // 1. Successful wallet restoration and correct wallet status
  @Test
  fun successfulWalletRestorationAndCorrectWalletStatus() {
    val fileName = "manager_restore.enc"
    val keyAlias = "manager_restore_key"
    val storage = storage(fileName, keyAlias)
    val originalWallet = HDWallet(128, "")
    val expectedAddress = originalWallet.getAddressForCoin(CoinType.ETHEREUM)
    storage.saveMnemonic(originalWallet.mnemonic())

    val manager = WalletManager(storage)
    assertFalse(manager.isInitialized)
    assertFalse(manager.isRestored)
    assertFalse(manager.hasError)

    manager.initialize()

    val status = manager.getStatus()
    assertEquals(true, status["initialized"])
    assertEquals(true, status["created"])
    assertEquals(false, status["error"])
    assertEquals(false, status["locked"])

    assertTrue(manager.isInitialized)
    assertTrue(manager.isRestored)
    assertFalse(manager.hasError)
    assertFalse(manager.locked)
    assertEquals(expectedAddress, manager.getAddress())
  }

  // 2. Missing wallet data and locked status
  @Test
  fun missingWalletDataAndLockedStatus() {
    val fileName = "manager_missing.enc"
    val keyAlias = "manager_missing_key"
    File(context.filesDir, fileName).delete()
    val storage = storage(fileName, keyAlias)

    val manager = WalletManager(storage)
    manager.initialize()

    val status = manager.getStatus()
    assertEquals(true, status["initialized"])
    assertEquals(false, status["created"])
    assertEquals(false, status["error"])

    assertTrue(manager.isInitialized)
    assertFalse(manager.isRestored)
    assertFalse(manager.hasError)

    val error = assertThrows(IllegalStateException::class.java) {
      manager.getAddress()
    }
    assertTrue(error.message?.contains("Create a wallet before requesting its address.") == true)
  }

  // 3. Corrupted wallet data, safe error status, and preservation of encrypted bytes
  @Test
  fun corruptedWalletDataSafeErrorStatusAndPreservationOfEncryptedBytes() {
    val fileName = "manager_corrupt.enc"
    val keyAlias = "manager_corrupt_key"
    val storage = storage(fileName, keyAlias)
    storage.saveMnemonic(HDWallet(128, "").mnemonic())

    val corruptBytes = byteArrayOf(0xDE.toByte(), 0xAD.toByte(), 0xBE.toByte(), 0xEF.toByte(), 0x01, 0x02)
    val file = File(context.filesDir, fileName)
    file.writeBytes(corruptBytes)

    val manager = WalletManager(storage)
    manager.initialize()

    val status = manager.getStatus()
    assertEquals(false, status["created"])
    assertEquals(true, status["error"])

    assertFalse(manager.isRestored)
    assertTrue(manager.hasError)

    // Preserved bytes verification: file must remain on disk with exact bytes
    assertTrue(file.exists())
    assertArrayEquals(corruptBytes, file.readBytes())

    val error = assertThrows(IllegalStateException::class.java) {
      manager.getAddress()
    }
    assertTrue(error.message?.contains("Unable to restore wallet.") == true)
  }

  // 4. Repeated initialization — restore only once
  @Test
  fun repeatedInitializationRestoresOnlyOnce() {
    val fileName = "manager_repeated_once.enc"
    val keyAlias = "manager_repeated_once_key"
    val trackingStorage = TrackingWalletStorage(context, AesGcmCrypto(keyAlias), fileName)
    val wallet = HDWallet(128, "")
    val expectedAddress = wallet.getAddressForCoin(CoinType.ETHEREUM)
    trackingStorage.saveMnemonic(wallet.mnemonic())

    val manager = WalletManager(trackingStorage)
    assertEquals(0, trackingStorage.readCount.get())

    // Call initialize 5 times
    manager.initialize()
    manager.initialize()
    manager.initialize()
    manager.initialize()
    manager.initialize()

    // Must have restored from storage exactly once
    assertEquals(1, trackingStorage.readCount.get())

    val status = manager.getStatus()
    assertEquals(true, status["initialized"])
    assertEquals(true, status["created"])
    assertEquals(false, status["error"])
    assertEquals(expectedAddress, manager.getAddress())
  }

  // 5. Concurrent initialization — no duplicate restoration or race conditions
  @Test
  fun concurrentInitializationNoDuplicateRestorationOrRaceConditions() {
    val fileName = "manager_concurrent_once.enc"
    val keyAlias = "manager_concurrent_once_key"
    val trackingStorage = TrackingWalletStorage(context, AesGcmCrypto(keyAlias), fileName)
    val wallet = HDWallet(128, "")
    val expectedAddress = wallet.getAddressForCoin(CoinType.ETHEREUM)
    trackingStorage.saveMnemonic(wallet.mnemonic())

    val manager = WalletManager(trackingStorage)
    val threadCount = 10
    val executor = Executors.newFixedThreadPool(threadCount)
    val startLatch = CountDownLatch(1)
    val doneLatch = CountDownLatch(threadCount)
    val successCount = AtomicInteger(0)

    for (i in 0 until threadCount) {
      executor.execute {
        try {
          startLatch.await()
          manager.initialize()
          val status = manager.getStatus()
          val address = manager.getAddress()
          if (status["created"] == true && status["error"] == false && address == expectedAddress) {
            successCount.incrementAndGet()
          }
        } finally {
          doneLatch.countDown()
        }
      }
    }

    startLatch.countDown()
    assertTrue(doneLatch.await(5, TimeUnit.SECONDS))
    assertEquals(threadCount, successCount.get())
    // Concurrent execution must execute restoration exactly once across all threads
    assertEquals(1, trackingStorage.readCount.get())
    executor.shutdown()
  }

  // 6. getAddress() after successful restoration
  @Test
  fun getAddressAfterSuccessfulRestoration() {
    val fileName = "manager_get_address_success.enc"
    val keyAlias = "manager_get_address_success_key"
    val storage = storage(fileName, keyAlias)
    val wallet = HDWallet(128, "")
    val expectedAddress = wallet.getAddressForCoin(CoinType.ETHEREUM)
    storage.saveMnemonic(wallet.mnemonic())

    val manager = WalletManager(storage)
    manager.initialize()

    val address = manager.getAddress()
    assertEquals(expectedAddress, address)
    assertTrue(address.startsWith("0x"))
    assertEquals(42, address.length)
  }

  // 7. getAddress() after restoration failure
  @Test
  fun getAddressAfterRestorationFailure() {
    val fileName = "manager_get_address_fail.enc"
    val keyAlias = "manager_get_address_fail_key"
    val storage = storage(fileName, keyAlias)
    File(context.filesDir, fileName).writeBytes(byteArrayOf(1, 2, 3, 4))

    val manager = WalletManager(storage)
    manager.initialize()

    assertTrue(manager.hasError)

    val error1 = assertThrows(IllegalStateException::class.java) {
      manager.getAddress()
    }
    assertEquals("Unable to restore wallet.", error1.message)

    // Subsequent calls still fail safely without leaking data
    val error2 = assertThrows(IllegalStateException::class.java) {
      manager.getAddress()
    }
    assertEquals("Unable to restore wallet.", error2.message)
  }

  @Test
  fun safeStatusReturnsOnlyBooleansWithoutExposingSecrets() {
    val fileName = "manager_safe_status.enc"
    val keyAlias = "manager_safe_status_key"
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)

    val status = manager.getStatus()
    assertEquals(setOf("initialized", "created", "error", "locked"), status.keys)
    assertTrue(status["initialized"] is Boolean)
    assertTrue(status["created"] is Boolean)
    assertTrue(status["error"] is Boolean)
    assertTrue(status["locked"] is Boolean)
  }

  @Test
  fun lockAndUnlockWalletControlsAddressAccessAndStatus() {
    val fileName = "manager_lock_test.enc"
    val keyAlias = "manager_lock_test_key"
    val storage = storage(fileName, keyAlias)
    val wallet = HDWallet(128, "")
    val expectedAddress = wallet.getAddressForCoin(CoinType.ETHEREUM)
    storage.saveMnemonic(wallet.mnemonic())

    val manager = WalletManager(storage)
    manager.initialize()
    assertEquals(false, manager.getStatus()["locked"])
    assertEquals(expectedAddress, manager.getAddress())

    // Lock wallet
    manager.lockWallet()
    assertEquals(true, manager.getStatus()["locked"])
    assertTrue(manager.locked)
    val error = assertThrows(IllegalStateException::class.java) {
      manager.getAddress()
    }
    assertEquals("Wallet is locked.", error.message)

    // Unlock wallet
    manager.unlockWallet()
    assertEquals(false, manager.getStatus()["locked"])
    assertFalse(manager.locked)
    assertEquals(expectedAddress, manager.getAddress())
  }

  @Test
  fun importWalletWithValidMnemonicDerivesAddressAndStoresEncrypted() {
    val fileName = "manager_import.enc"
    val keyAlias = "manager_import_key"
    File(context.filesDir, fileName).delete()
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)

    val sampleWallet = HDWallet(128, "")
    val mnemonic = sampleWallet.mnemonic()
    val expectedAddress = sampleWallet.getAddressForCoin(CoinType.ETHEREUM)

    val result = manager.importWallet(mnemonic)
    assertEquals("ethereum", result["chain"])
    assertEquals(expectedAddress, result["address"])
    assertEquals(expectedAddress, manager.getAddress())

    val status = manager.getStatus()
    assertEquals(true, status["created"])
    assertEquals(false, status["error"])
    assertEquals(false, status["locked"])

    // Encrypted persistence verification
    val persistedBytes = File(context.filesDir, fileName).readBytes()
    assertTrue(persistedBytes.isNotEmpty())
    assertFalse(persistedBytes.toString(Charsets.UTF_8).contains(mnemonic))
  }

  @Test
  fun getRecoveryPhraseReturns12Words() {
    val fileName = "manager_phrase.enc"
    val keyAlias = "manager_phrase_key"
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)
    manager.createWallet()

    val words = manager.getRecoveryPhrase()
    assertEquals(12, words.size)
    for (word in words) {
      assertTrue(word.isNotBlank())
    }
  }

  @Test
  fun transientFailureDoesNotMarkInitializedAndCanRecoverOnSubsequentCall() {
    val fileName = "manager_transient.enc"
    val keyAlias = "manager_transient_key"
    val failingStorage = TransientFailingStorage(context, AesGcmCrypto(keyAlias), fileName)
    val wallet = HDWallet(128, "")
    val expectedAddress = wallet.getAddressForCoin(CoinType.ETHEREUM)
    failingStorage.saveMnemonic(wallet.mnemonic())

    failingStorage.fail = true
    val manager = WalletManager(failingStorage)
    manager.initialize()

    val failedStatus = manager.getStatus()
    assertEquals(false, failedStatus["created"])
    assertEquals(true, failedStatus["error"])
    assertFalse(manager.isInitialized)

    // Resolve transient failure and verify recovery
    failingStorage.fail = false
    manager.initialize()

    val recoveredStatus = manager.getStatus()
    assertEquals(true, recoveredStatus["initialized"])
    assertEquals(true, recoveredStatus["created"])
    assertEquals(false, recoveredStatus["error"])
    assertTrue(manager.isInitialized)
    assertEquals(expectedAddress, manager.getAddress())
  }

  @Test
  fun createWalletStoresEncryptedMnemonicAndEnablesAddressAccess() {
    val fileName = "manager_create.enc"
    val keyAlias = "manager_create_key"
    File(context.filesDir, fileName).delete()
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)

    val result = manager.createWallet()
    assertEquals("ethereum", result["chain"])
    val address = result["address"]
    assertNotNull(address)
    assertTrue(address!!.isNotBlank())
    assertEquals(address, manager.getAddress())

    val status = manager.getStatus()
    assertEquals(true, status["initialized"])
    assertEquals(true, status["created"])
    assertEquals(false, status["error"])

    val persistedBytes = File(context.filesDir, fileName).readBytes()
    assertTrue(persistedBytes.isNotEmpty())
  }

  @Test
  fun bstcWalletModuleInstantiatesWithCustomProvider() {
    val fileName = "module_provider.enc"
    val keyAlias = "module_provider_key"
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)
    val module = BstcWalletModule(walletManagerProvider = { manager })

    assertEquals("BstcWallet", module.definition().name)
  }

  @Test
  fun signsTransactionSuccessfullyWithCorrectActiveSender() {
    val fileName = "manager_sign_valid.enc"
    val keyAlias = "manager_sign_valid_key"
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)
    val created = manager.createWallet()
    val address = created["address"]!!

    val params = mapOf(
      "to" to "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
      "amountWei" to "500000000000000000", // 0.5 ETH
      "chainId" to 11155111L,
      "nonce" to 0L,
      "gasLimit" to "21000",
      "maxFeePerGas" to "25000000000",
      "maxPriorityFeePerGas" to "1500000000",
      "expectedSender" to address,
    )

    val result = manager.signTransaction(params)
    val signedTx = result["signedTransaction"] as String
    val sender = result["sender"] as String
    val chainId = result["chainId"] as Long

    assertTrue("Signed transaction hex must start with 0x02", signedTx.startsWith("0x02"))
    assertEquals(address, sender)
    assertEquals(11155111L, chainId)
  }

  @Test
  fun signTransactionRejectsWhenWalletLocked() {
    val fileName = "manager_sign_locked.enc"
    val keyAlias = "manager_sign_locked_key"
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)
    manager.createWallet()
    manager.lockWallet()

    val params = mapOf(
      "to" to "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
      "amountWei" to "100000000000000000",
      "chainId" to 1L,
      "nonce" to 0L,
      "gasLimit" to "21000",
      "maxFeePerGas" to "20000000000",
      "maxPriorityFeePerGas" to "1000000000",
    )

    val err = assertThrows(IllegalStateException::class.java) {
      manager.signTransaction(params)
    }
    assertTrue(err.message?.contains("Wallet is locked") == true)
  }

  @Test
  fun signTransactionRejectsMismatchedExpectedSender() {
    val fileName = "manager_sign_mismatch.enc"
    val keyAlias = "manager_sign_mismatch_key"
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)
    manager.createWallet()

    val params = mapOf(
      "to" to "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
      "amountWei" to "100000000000000000",
      "chainId" to 1L,
      "nonce" to 0L,
      "gasLimit" to "21000",
      "maxFeePerGas" to "20000000000",
      "maxPriorityFeePerGas" to "1000000000",
      "expectedSender" to "0x0000000000000000000000000000000000000001",
    )

    val err = assertThrows(IllegalArgumentException::class.java) {
      manager.signTransaction(params)
    }
    assertTrue(err.message?.contains("does not match expected sender") == true)
  }

  @Test
  fun signTransactionRejectsInvalidRecipientAndChainId() {
    val fileName = "manager_sign_invalid.enc"
    val keyAlias = "manager_sign_invalid_key"
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)
    manager.createWallet()

    // Invalid to address
    assertThrows(IllegalArgumentException::class.java) {
      manager.signTransaction(
        mapOf(
          "to" to "not-a-valid-eth-address",
          "amountWei" to "100000000000000000",
          "chainId" to 1L,
          "nonce" to 0L,
          "gasLimit" to "21000",
          "maxFeePerGas" to "20000000000",
          "maxPriorityFeePerGas" to "1000000000",
        )
      )
    }

    // Invalid chainId
    assertThrows(IllegalArgumentException::class.java) {
      manager.signTransaction(
        mapOf(
          "to" to "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
          "amountWei" to "100000000000000000",
          "chainId" to 0L,
          "nonce" to 0L,
          "gasLimit" to "21000",
          "maxFeePerGas" to "20000000000",
          "maxPriorityFeePerGas" to "1000000000",
        )
      )
    }
  }

  @Test
  fun signsErc20TransactionWithCalldataSuccessfully() {
    val fileName = "manager_sign_erc20.enc"
    val keyAlias = "manager_sign_erc20_key"
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)
    val info = manager.createWallet()
    val activeAddress = info["address"] as String

    val calldata = "0xa9059cbb" +
      "000000000000000000000000742d35cc6634c0532925a3b844bc454e4438f44e" +
      "000000000000000000000000000000000000000000000000000000000016e360"

    val params = mapOf(
      "to" to "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
      "amountWei" to "0",
      "data" to calldata,
      "chainId" to 11155111L,
      "nonce" to 0L,
      "gasLimit" to "65000",
      "maxFeePerGas" to "25000000000",
      "maxPriorityFeePerGas" to "1500000000",
      "expectedSender" to activeAddress,
    )

    val result = manager.signTransaction(params)
    val signedTx = result["signedTransaction"] as String
    assertTrue("Signed transaction must start with 0x02", signedTx.startsWith("0x02"))
    assertEquals(activeAddress, result["sender"])
    assertEquals(11155111L, result["chainId"])
  }

  @Test
  fun signErc20TransactionRejectsWhenWalletLocked() {
    val fileName = "manager_sign_erc20_lock.enc"
    val keyAlias = "manager_sign_erc20_lock_key"
    val storage = storage(fileName, keyAlias)
    val manager = WalletManager(storage)
    manager.createWallet()
    manager.lockWallet()

    val calldata = "0xa9059cbb000000000000000000000000742d35cc6634c0532925a3b844bc454e4438f44e000000000000000000000000000000000000000000000000000000000016e360"
    val error = assertThrows(IllegalStateException::class.java) {
      manager.signTransaction(
        mapOf(
          "to" to "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
          "amountWei" to "0",
          "data" to calldata,
          "chainId" to 11155111L,
          "nonce" to 0L,
          "gasLimit" to "65000",
          "maxFeePerGas" to "25000000000",
          "maxPriorityFeePerGas" to "1500000000",
        )
      )
    }
    assertEquals("Wallet is locked. Unlock before signing transactions.", error.message)
  }

  private fun storage(fileName: String, keyAlias: String) =
    WalletStorage(context, AesGcmCrypto(keyAlias), fileName)

  private class TrackingWalletStorage(
    context: Context,
    crypto: AesGcmCrypto,
    fileName: String,
  ) : WalletStorage(context, crypto, fileName) {
    val readCount = AtomicInteger(0)

    override fun readMnemonic(): String? {
      readCount.incrementAndGet()
      return super.readMnemonic()
    }
  }

  private class TransientFailingStorage(
    context: Context,
    crypto: AesGcmCrypto,
    fileName: String,
  ) : WalletStorage(context, crypto, fileName) {
    var fail = false

    override fun readMnemonic(): String? {
      if (fail) throw IllegalStateException("Transient read failure")
      return super.readMnemonic()
    }
  }
}
