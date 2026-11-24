package expo.modules.bstcwallet

import android.content.Context
import android.util.AtomicFile
import java.io.File

internal open class WalletStorage(
  context: Context,
  private val crypto: AesGcmCrypto,
  fileName: String = FILE_NAME,
) {
  private val atomicFile = AtomicFile(File(context.filesDir, fileName))

  open fun saveMnemonic(mnemonic: String) {
    val encrypted = crypto.encrypt(mnemonic)
    val bytes = ByteArray(IV_LENGTH + encrypted.ciphertext.size)
    encrypted.iv.copyInto(bytes)
    encrypted.ciphertext.copyInto(bytes, IV_LENGTH)

    var stream: java.io.FileOutputStream? = null
    try {
      stream = atomicFile.startWrite()
      stream.write(bytes)
      atomicFile.finishWrite(stream)
    } catch (_: Exception) {
      stream?.let(atomicFile::failWrite)
      throw IllegalStateException("Unable to store encrypted wallet data.")
    } finally {
      bytes.fill(0)
    }
  }

  open fun readMnemonic(): String? {
    if (!atomicFile.baseFile.exists()) return null

    val bytes = try {
      atomicFile.openRead().use { it.readBytes() }
    } catch (_: Exception) {
      throw IllegalStateException("Stored wallet data cannot be read.")
    }
    try {
      if (bytes.size <= IV_LENGTH) throw IllegalStateException()
      val encrypted = EncryptedData(
        iv = bytes.copyOfRange(0, IV_LENGTH),
        ciphertext = bytes.copyOfRange(IV_LENGTH, bytes.size),
      )
      val plaintext = crypto.decrypt(encrypted)
      return try {
        plaintext.toString(Charsets.UTF_8)
      } finally {
        plaintext.fill(0)
      }
    } catch (_: Exception) {
      throw IllegalStateException("Stored wallet data is invalid or unavailable.")
    } finally {
      bytes.fill(0)
    }
  }

  open fun clear() {
    atomicFile.delete()
  }

  private companion object {
    const val FILE_NAME = "bstc_wallet.enc"
    const val IV_LENGTH = 12
  }
}
