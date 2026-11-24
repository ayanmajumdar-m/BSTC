package expo.modules.bstcwallet

import android.content.Context
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import wallet.core.jni.CoinType
import wallet.core.jni.HDWallet
import java.io.File

@RunWith(AndroidJUnit4::class)
class WalletStorageInstrumentedTest {
  companion object {
    init {
      System.loadLibrary("TrustWalletCore")
    }
  }

  private val context: Context =
    InstrumentationRegistry.getInstrumentation().targetContext.applicationContext

  @Test
  fun encryptedMnemonicPersistsAndRestoresSameEthereumAddress() {
    val fileName = "wallet_storage_round_trip.enc"
    val keyAlias = "wallet_storage_round_trip_key"
    val storage = storage(fileName, keyAlias)
    val wallet = HDWallet(128, "")
    val originalAddress = wallet.getAddressForCoin(CoinType.ETHEREUM)

    storage.saveMnemonic(wallet.mnemonic())
    val restoredMnemonic = storage(fileName, keyAlias).readMnemonic()
      ?: throw AssertionError("Expected stored wallet data.")
    val restoredWallet = HDWallet(restoredMnemonic, "")
    val persistedBytes = File(context.filesDir, fileName).readBytes()

    assertEquals(originalAddress, restoredWallet.getAddressForCoin(CoinType.ETHEREUM))
    assertFalse(persistedBytes.toString(Charsets.UTF_8).contains(wallet.mnemonic()))
    assertTrue(persistedBytes.isNotEmpty())
  }

  @Test
  fun missingWalletDataReturnsNull() {
    val fileName = "wallet_storage_missing.enc"
    File(context.filesDir, fileName).delete()

    assertNull(storage(fileName, "wallet_storage_missing_key").readMnemonic())
  }

  @Test
  fun corruptedWalletDataIsRejectedAndPreserved() {
    val fileName = "wallet_storage_corrupt.enc"
    val keyAlias = "wallet_storage_corrupt_key"
    storage(fileName, keyAlias).saveMnemonic(HDWallet(128, "").mnemonic())
    File(context.filesDir, fileName).writeBytes(byteArrayOf(1, 2, 3, 4))

    assertThrows(IllegalStateException::class.java) {
      storage(fileName, keyAlias).readMnemonic()
    }
    assertTrue(File(context.filesDir, fileName).exists())
  }

  private fun storage(fileName: String, keyAlias: String) =
    WalletStorage(context, AesGcmCrypto(keyAlias), fileName)
}
