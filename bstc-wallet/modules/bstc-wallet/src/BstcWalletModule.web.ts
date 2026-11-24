import { registerWebModule, NativeModule } from 'expo';

class BstcWalletModule extends NativeModule<{}> {
  async createWallet() {
    return { address: '0x8f2a63B19E47c0F198e3bF41065c71d02E244b9c', chain: 'ethereum' as const };
  }
  async importWallet(_mnemonic: string) {
    return { address: '0x8f2a63B19E47c0F198e3bF41065c71d02E244b9c', chain: 'ethereum' as const };
  }
  async getAddress() {
    return '0x8f2a63B19E47c0F198e3bF41065c71d02E244b9c';
  }
  async getWalletStatus() {
    return { initialized: true, created: false, error: false, locked: false };
  }
  async getRecoveryPhrase() {
    return [];
  }
  async lockWallet() {}
  async unlockWallet() {}
  async signTransaction(_params: any) {
    throw new Error('Native transaction signing is not available on web.');
  }
}

export default registerWebModule(BstcWalletModule, 'BstcWalletModule');
