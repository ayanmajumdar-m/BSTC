package expo.modules.bstcwallet

import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class BstcWalletCryptoInstrumentedTest {
  private val crypto = AesGcmCrypto("bstc_wallet_test_key")

  @Test
  fun encryptsAndDecryptsPlaintext() {
    val plaintext = "abandon ability able about above absent absorb abstract absurd abuse access accident"
    val encrypted = crypto.encrypt(plaintext)

    assertArrayEquals(plaintext.toByteArray(Charsets.UTF_8), crypto.decrypt(encrypted))
    assertTrue(encrypted.iv.size == 12)
  }

  @Test
  fun rejectsTamperedCiphertext() {
    val encrypted = crypto.encrypt("mnemonic words")
    val tampered = encrypted.copy(ciphertext = encrypted.ciphertext.copyOf().also {
      it[it.lastIndex] = (it.last().toInt() xor 1).toByte()
    })

    assertThrows(IllegalStateException::class.java) { crypto.decrypt(tampered) }
  }

  @Test
  fun rejectsWrongIv() {
    val encrypted = crypto.encrypt("mnemonic words")
    val wrongIv = encrypted.copy(iv = encrypted.iv.copyOf().also {
      it[0] = (it[0].toInt() xor 1).toByte()
    })

    assertThrows(IllegalStateException::class.java) { crypto.decrypt(wrongIv) }
  }

  @Test
  fun ciphertextDoesNotContainPlaintextMnemonic() {
    val mnemonic = "abandon ability able about above absent absorb abstract absurd abuse access accident"
    val encrypted = crypto.encrypt(mnemonic)
    val mnemonicBytes = mnemonic.toByteArray(Charsets.UTF_8)

    assertFalse(encrypted.ciphertext.toString(Charsets.UTF_8).contains(mnemonic))
    assertFalse(encrypted.ciphertext.asList().windowed(mnemonicBytes.size).any { window ->
      window.map { it.toByte() } == mnemonicBytes.toList()
    })
  }
}
