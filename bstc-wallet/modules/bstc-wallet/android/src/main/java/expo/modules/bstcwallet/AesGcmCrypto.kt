package expo.modules.bstcwallet

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

internal data class EncryptedData(val iv: ByteArray, val ciphertext: ByteArray)

internal class AesGcmCrypto(private val keyAlias: String) {
  fun encrypt(plaintext: String): EncryptedData {
    try {
      val cipher = Cipher.getInstance(TRANSFORMATION)
      cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey())
      return EncryptedData(cipher.iv, cipher.doFinal(plaintext.toByteArray(Charsets.UTF_8)))
    } catch (_: Exception) {
      throw IllegalStateException("Unable to encrypt wallet data.")
    }
  }

  fun decrypt(encryptedData: EncryptedData): ByteArray {
    require(encryptedData.iv.size == IV_LENGTH && encryptedData.ciphertext.size >= TAG_LENGTH_BYTES) {
      "Encrypted wallet data is invalid."
    }

    try {
      val cipher = Cipher.getInstance(TRANSFORMATION)
      cipher.init(
        Cipher.DECRYPT_MODE,
        getOrCreateKey(),
        GCMParameterSpec(TAG_LENGTH_BITS, encryptedData.iv),
      )
      return cipher.doFinal(encryptedData.ciphertext)
    } catch (_: Exception) {
      throw IllegalStateException("Unable to decrypt wallet data.")
    }
  }

  private fun getOrCreateKey(): SecretKey {
    val keyStore = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
    (keyStore.getKey(keyAlias, null) as? SecretKey)?.let { return it }

    val keyGenerator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
    keyGenerator.init(
      KeyGenParameterSpec.Builder(
        keyAlias,
        KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
      )
        .setKeySize(KEY_SIZE_BITS)
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setRandomizedEncryptionRequired(true)
        .build(),
    )
    return keyGenerator.generateKey()
  }

  private companion object {
    const val ANDROID_KEYSTORE = "AndroidKeyStore"
    const val TRANSFORMATION = "AES/GCM/NoPadding"
    const val KEY_SIZE_BITS = 256
    const val IV_LENGTH = 12
    const val TAG_LENGTH_BITS = 128
    const val TAG_LENGTH_BYTES = TAG_LENGTH_BITS / 8
  }
}
