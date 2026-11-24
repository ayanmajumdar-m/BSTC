package expo.modules.bstcwallet

import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class BstcWalletModule internal constructor(
  private val walletManagerProvider: (() -> WalletManager)? = null,
) : Module() {
  constructor() : this(null)

  private val walletManager by lazy {
    walletManagerProvider?.invoke() ?: WalletManager(walletStorage())
  }

  override fun definition() = ModuleDefinition {
    Name("BstcWallet")

    OnCreate {
      walletManager.initialize()
    }

    AsyncFunction("createWallet") {
      walletManager.createWallet()
    }

    AsyncFunction("importWallet") { mnemonic: String ->
      walletManager.importWallet(mnemonic)
    }

    AsyncFunction("getWalletStatus") {
      walletManager.getStatus()
    }

    AsyncFunction("getAddress") {
      walletManager.getAddress()
    }

    AsyncFunction("getRecoveryPhrase") {
      walletManager.getRecoveryPhrase()
    }

    AsyncFunction("lockWallet") {
      walletManager.lockWallet()
    }

    AsyncFunction("unlockWallet") {
      walletManager.unlockWallet()
    }

    AsyncFunction("signTransaction") { params: Map<String, Any?> ->
      walletManager.signTransaction(params)
    }
  }

  private fun walletStorage(): WalletStorage {
    val context: Context = appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("Android application context is unavailable.")
    return WalletStorage(context, AesGcmCrypto("bstc_wallet_encryption_key"))
  }
}
