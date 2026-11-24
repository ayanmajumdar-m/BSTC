import { NativeModule, requireNativeModule } from 'expo';

export type WalletInfo = {
  address: string;
  chain: 'ethereum';
};

export type WalletStatus = {
  initialized: boolean;
  created: boolean;
  error: boolean;
  locked?: boolean;
};

export type SignTransactionParams = {
  to: string;
  amountWei: string;
  chainId: number;
  nonce: number;
  gasLimit: string;
  maxFeePerGas: string;
  maxPriorityFeePerGas: string;
  data?: string;
  expectedSender?: string;
};

export type SignTransactionResult = {
  signedTransaction: `0x${string}`;
  sender: string;
  chainId: number;
};

declare class BstcWalletModule extends NativeModule {
  createWallet(): Promise<WalletInfo>;
  importWallet(mnemonic: string): Promise<WalletInfo>;
  getAddress(): Promise<string>;
  getWalletStatus(): Promise<WalletStatus>;
  getRecoveryPhrase(): Promise<string[]>;
  lockWallet(): Promise<void>;
  unlockWallet(): Promise<void>;
  signTransaction(params: SignTransactionParams): Promise<SignTransactionResult>;
}

export default requireNativeModule<BstcWalletModule>('BstcWallet');
