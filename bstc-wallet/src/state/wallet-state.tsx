import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { Alert, Platform } from 'react-native';

import BstcWalletModule, {
  WalletStatus,
  SignTransactionParams,
  SignTransactionResult,
} from '../../modules/bstc-wallet/src/BstcWalletModule';
import { CHAINS, type ChainKey } from '../config/rpc';
import {
  fetchEthBalance,
  fetchNetworkInfo,
  normalizeRpcError,
  type NetworkInfo,
} from '../services/ethereum/client';
import {
  prepareEthTransfer,
  prepareErc20Transfer,
  signAndBroadcastEthTransfer,
  signAndBroadcastErc20Transfer,
  waitForTransactionConfirmation,
  getTrackedTransactions,
  type TrackedTransaction,
  type BroadcastResult,
  type ConfirmationResult,
} from '../services/ethereum/transactions';
import {
  fetchMultipleTokenBalances,
  type TokenBalanceResult,
} from '../services/ethereum/tokens';

export type WalletContextType = {
  hasWallet: boolean;
  isLocked: boolean;
  address: string;
  walletName: string;
  networkLabel: string;
  isLoading: boolean;
  error: string | null;

  // Ethereum blockchain connectivity
  activeChain: ChainKey;
  balance: string;
  rawBalance: bigint | null;
  formattedBalance: string;
  isFetchingBalance: boolean;
  balanceError: string | null;
  chainId: number | null;
  blockNumber: bigint | null;
  isOnline: boolean;

  // ERC-20 token support
  tokenBalances: Record<string, TokenBalanceResult>;

  // Transaction signing & broadcasting
  sendEth: (to: string, amountEth: string) => Promise<BroadcastResult>;
  sendErc20: (
    tokenAddress: `0x${string}`,
    to: string,
    amountStr: string
  ) => Promise<BroadcastResult>;
  isSending: boolean;
  sendError: string | null;
  transactions: TrackedTransaction[];
  waitForConfirmation: (txHash: `0x${string}`) => Promise<ConfirmationResult>;

  setHasWallet: (hasWallet: boolean) => void;
  setWalletName: (name: string) => void;
  setNetworkLabel: (network: string) => void;
  setActiveChain: (chain: ChainKey) => void;
  refreshBalance: () => Promise<void>;
  verifyNetwork: (chain?: ChainKey) => Promise<NetworkInfo>;

  signOut: () => Promise<void>;
  createWallet: (name?: string) => Promise<string>;
  restoreWallet: (password?: string) => Promise<void>;
  importWallet: (phrase: string, name?: string) => Promise<string>;
  backupWallet: () => Promise<void>;
  lockWallet: () => Promise<void>;
  unlockWallet: () => Promise<void>;
  getRecoveryPhrase: () => Promise<string[]>;
  refreshStatus: () => Promise<void>;
};

const WalletContext = createContext<WalletContextType | undefined>(undefined);

const isNativeAvailable = Platform.OS === 'android' && Boolean(BstcWalletModule);

async function nativeGetStatus(): Promise<WalletStatus> {
  if (!isNativeAvailable) {
    return { initialized: true, created: false, error: false, locked: false };
  }
  return await BstcWalletModule.getWalletStatus();
}

async function nativeGetAddress(): Promise<string> {
  if (!isNativeAvailable) {
    throw new Error('Native wallet module is not available on this platform.');
  }
  return await BstcWalletModule.getAddress();
}

async function nativeCreateWallet(): Promise<string> {
  if (!isNativeAvailable) {
    throw new Error('Native wallet module is not available on this platform.');
  }
  const result = await BstcWalletModule.createWallet();
  return result.address;
}

async function nativeImportWallet(mnemonic: string): Promise<string> {
  if (!isNativeAvailable) {
    throw new Error('Native wallet module is not available on this platform.');
  }
  const result = await BstcWalletModule.importWallet(mnemonic);
  return result.address;
}

async function nativeGetRecoveryPhrase(): Promise<string[]> {
  if (!isNativeAvailable) {
    throw new Error('Native wallet module is not available on this platform.');
  }
  return await BstcWalletModule.getRecoveryPhrase();
}

async function nativeLockWallet(): Promise<void> {
  if (isNativeAvailable) {
    await BstcWalletModule.lockWallet();
  }
}

async function nativeUnlockWallet(): Promise<void> {
  if (isNativeAvailable) {
    await BstcWalletModule.unlockWallet();
  }
}

async function nativeSignTransaction(
  params: SignTransactionParams
): Promise<SignTransactionResult> {
  if (!isNativeAvailable) {
    throw new Error('Native wallet module is not available on this platform.');
  }
  return await BstcWalletModule.signTransaction(params);
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [hasWallet, setHasWallet] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [address, setAddress] = useState('');
  const [walletName, setWalletName] = useState('Main Wallet 01');
  const [networkLabel, setNetworkLabelState] = useState('Ethereum');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Ethereum connectivity state
  const [activeChain, setActiveChainState] = useState<ChainKey>('mainnet');
  const [balance, setBalance] = useState('0.0000 ETH');
  const [rawBalance, setRawBalance] = useState<bigint | null>(null);
  const [formattedBalance, setFormattedBalance] = useState('0.0');
  const [isFetchingBalance, setIsFetchingBalance] = useState(false);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(CHAINS.mainnet.id);
  const [blockNumber, setBlockNumber] = useState<bigint | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  // ERC-20 token balances state
  const [tokenBalances, setTokenBalances] = useState<Record<string, TokenBalanceResult>>({});

  // Transaction signing & broadcasting state
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<TrackedTransaction[]>([]);

  useEffect(() => {
    if (address) {
      setTransactions(getTrackedTransactions(address, activeChain));
    } else {
      setTransactions([]);
    }
  }, [address, activeChain]);

  const fetchTokenBalancesForAddress = useCallback(
    async (targetAddress: string, targetChain: ChainKey) => {
      if (!targetAddress) {
        setTokenBalances({});
        return;
      }
      try {
        const results = await fetchMultipleTokenBalances(targetAddress, targetChain);
        setTokenBalances(results);
      } catch (err) {
        console.warn('Failed to fetch token balances:', err);
      }
    },
    []
  );

  const fetchBalanceForAddress = useCallback(
    async (targetAddress: string, targetChain: ChainKey) => {
      if (!targetAddress) {
        setBalance(`0.0000 ${CHAINS[targetChain].symbol}`);
        setRawBalance(null);
        setFormattedBalance('0.0');
        return;
      }

      setIsFetchingBalance(true);
      setBalanceError(null);

      try {
        const [balResult, netInfo] = await Promise.all([
          fetchEthBalance(targetAddress, targetChain),
          fetchNetworkInfo(targetChain),
        ]);

        setBalance(balResult.display);
        setRawBalance(balResult.raw);
        setFormattedBalance(balResult.formatted);
        setChainId(netInfo.chainId);
        setBlockNumber(netInfo.blockNumber);
        setIsOnline(true);
      } catch (err) {
        const friendly = normalizeRpcError(err);
        setBalanceError(friendly);
        if (friendly.includes('offline') || friendly.includes('timed out')) {
          setIsOnline(false);
        }
      } finally {
        setIsFetchingBalance(false);
      }
    },
    []
  );

  const refreshBalance = useCallback(async () => {
    if (address && !isLocked) {
      await Promise.all([
        fetchBalanceForAddress(address, activeChain),
        fetchTokenBalancesForAddress(address, activeChain),
      ]);
    }
  }, [address, isLocked, activeChain, fetchBalanceForAddress, fetchTokenBalancesForAddress]);

  const verifyNetwork = useCallback(
    async (chain?: ChainKey): Promise<NetworkInfo> => {
      const target = chain || activeChain;
      const info = await fetchNetworkInfo(target);
      setChainId(info.chainId);
      setBlockNumber(info.blockNumber);
      setIsOnline(true);
      return info;
    },
    [activeChain]
  );

  const setActiveChain = useCallback(
    (newChain: ChainKey) => {
      setActiveChainState(newChain);
      setNetworkLabelState(CHAINS[newChain].networkLabel);
      if (address && !isLocked) {
        fetchBalanceForAddress(address, newChain);
        fetchTokenBalancesForAddress(address, newChain);
        verifyNetwork(newChain).catch(() => {});
      }
    },
    [address, isLocked, fetchBalanceForAddress, fetchTokenBalancesForAddress, verifyNetwork]
  );

  const setNetworkLabel = useCallback(
    (newLabel: string) => {
      const lower = newLabel.toLowerCase();
      if (lower.includes('sepolia')) {
        setActiveChain('sepolia');
      } else if (lower.includes('eth') || lower.includes('mainnet')) {
        setActiveChain('mainnet');
      }
    },
    [setActiveChain]
  );

  const refreshStatus = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const status = await nativeGetStatus();
      if (status.error) {
        setError('Unable to restore wallet from secure storage.');
        setHasWallet(false);
        setAddress('');
        setIsLocked(false);
        setBalance(`0.0000 ${CHAINS[activeChain].symbol}`);
        setRawBalance(null);
        setFormattedBalance('0.0');
      } else if (status.created) {
        setHasWallet(true);
        setIsLocked(Boolean(status.locked));
        if (!status.locked) {
          try {
            const addr = await nativeGetAddress();
            setAddress(addr);
            fetchBalanceForAddress(addr, activeChain);
            fetchTokenBalancesForAddress(addr, activeChain);
          } catch {
            setIsLocked(true);
          }
        }
      } else {
        setHasWallet(false);
        setAddress('');
        setIsLocked(false);
        setBalance(`0.0000 ${CHAINS[activeChain].symbol}`);
        setRawBalance(null);
        setFormattedBalance('0.0');
        setTokenBalances({});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setHasWallet(false);
      setAddress('');
      setIsLocked(false);
      setTokenBalances({});
    } finally {
      setIsLoading(false);
    }
  }, [activeChain, fetchBalanceForAddress, fetchTokenBalancesForAddress]);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const signOut = useCallback(async () => {
    try {
      await nativeLockWallet();
    } finally {
      setHasWallet(false);
      setIsLocked(true);
      setAddress('');
      setBalance('0.0000 ETH');
      setRawBalance(null);
      setFormattedBalance('0.0');
      setBalanceError(null);
      setTokenBalances({});
    }
  }, []);

  const createWallet = useCallback(
    async (name = 'Main Wallet 01'): Promise<string> => {
      setIsLoading(true);
      setError(null);
      try {
        const newAddress = await nativeCreateWallet();
        setAddress(newAddress);
        setWalletName(name);
        setHasWallet(true);
        setIsLocked(false);
        fetchBalanceForAddress(newAddress, activeChain);
        fetchTokenBalancesForAddress(newAddress, activeChain);
        return newAddress;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [activeChain, fetchBalanceForAddress, fetchTokenBalancesForAddress]
  );

  const importWallet = useCallback(
    async (phrase: string, name = 'Imported Wallet'): Promise<string> => {
      setIsLoading(true);
      setError(null);
      try {
        const newAddress = await nativeImportWallet(phrase);
        setAddress(newAddress);
        setWalletName(name);
        setHasWallet(true);
        setIsLocked(false);
        fetchBalanceForAddress(newAddress, activeChain);
        fetchTokenBalancesForAddress(newAddress, activeChain);
        return newAddress;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [activeChain, fetchBalanceForAddress, fetchTokenBalancesForAddress]
  );

  const restoreWallet = useCallback(
    async (_password?: string): Promise<void> => {
      setIsLoading(true);
      setError(null);
      try {
        const status = await nativeGetStatus();
        if (!status.created) {
          throw new Error('No encrypted wallet found to restore.');
        }
        if (status.error) {
          throw new Error('Unable to restore wallet from secure storage.');
        }
        const restoredAddress = await nativeGetAddress();
        setAddress(restoredAddress);
        setWalletName('Personal Vault (Restored)');
        setHasWallet(true);
        setIsLocked(false);
        fetchBalanceForAddress(restoredAddress, activeChain);
        fetchTokenBalancesForAddress(restoredAddress, activeChain);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [activeChain, fetchBalanceForAddress, fetchTokenBalancesForAddress]
  );

  const backupWallet = useCallback(async (): Promise<void> => {
    return new Promise<void>((resolve) => {
      setTimeout(resolve, 800);
    });
  }, []);

  const lockWallet = useCallback(async (): Promise<void> => {
    await nativeLockWallet();
    setIsLocked(true);
    setBalance(`0.0000 ${CHAINS[activeChain].symbol}`);
    setRawBalance(null);
    setFormattedBalance('0.0');
    setTokenBalances({});
  }, [activeChain]);

  const unlockWallet = useCallback(async (): Promise<void> => {
    await nativeUnlockWallet();
    try {
      const addr = await nativeGetAddress();
      setAddress(addr);
      setIsLocked(false);
      fetchBalanceForAddress(addr, activeChain);
      fetchTokenBalancesForAddress(addr, activeChain);
    } catch (err) {
      setIsLocked(true);
      throw err;
    }
  }, [activeChain, fetchBalanceForAddress, fetchTokenBalancesForAddress]);

  const getRecoveryPhrase = useCallback(async (): Promise<string[]> => {
    return await nativeGetRecoveryPhrase();
  }, []);

  const sendEth = useCallback(
    async (to: string, amountEth: string): Promise<BroadcastResult> => {
      if (!address || isLocked) {
        throw new Error('Wallet is locked or not available.');
      }
      setIsSending(true);
      setSendError(null);
      try {
        const prepared = await prepareEthTransfer(address, to, amountEth, activeChain);
        const result = await signAndBroadcastEthTransfer(prepared, nativeSignTransaction);
        setTransactions(getTrackedTransactions(address, activeChain));

        // Background receipt polling to update transaction status and refresh balance
        waitForTransactionConfirmation(result.txHash, activeChain)
          .then((conf) => {
            setTransactions(getTrackedTransactions(address, activeChain));
            if (conf.status === 'success') {
              fetchBalanceForAddress(address, activeChain);
            }
          })
          .catch((err) => {
            console.warn('Background tx confirmation tracking failed:', err);
            setTransactions(getTrackedTransactions(address, activeChain));
          });

        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setSendError(message);
        throw err;
      } finally {
        setIsSending(false);
      }
    },
    [address, isLocked, activeChain, fetchBalanceForAddress]
  );

  const sendErc20 = useCallback(
    async (
      tokenAddress: `0x${string}`,
      to: string,
      amountStr: string
    ): Promise<BroadcastResult> => {
      if (!address || isLocked) {
        throw new Error('Wallet is locked or not available.');
      }
      setIsSending(true);
      setSendError(null);
      try {
        const prepared = await prepareErc20Transfer(
          address,
          to,
          tokenAddress,
          amountStr,
          activeChain
        );
        const result = await signAndBroadcastErc20Transfer(
          prepared,
          nativeSignTransaction
        );
        setTransactions(getTrackedTransactions(address, activeChain));

        waitForTransactionConfirmation(result.txHash, activeChain)
          .then((conf) => {
            setTransactions(getTrackedTransactions(address, activeChain));
            if (conf.status === 'success') {
              fetchBalanceForAddress(address, activeChain);
              fetchTokenBalancesForAddress(address, activeChain);
            }
          })
          .catch((err) => {
            console.warn('Background ERC-20 tx confirmation tracking failed:', err);
            setTransactions(getTrackedTransactions(address, activeChain));
          });

        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setSendError(message);
        throw err;
      } finally {
        setIsSending(false);
      }
    },
    [address, isLocked, activeChain, fetchBalanceForAddress, fetchTokenBalancesForAddress]
  );

  const waitForConfirmation = useCallback(
    async (txHash: `0x${string}`): Promise<ConfirmationResult> => {
      const result = await waitForTransactionConfirmation(txHash, activeChain);
      setTransactions(getTrackedTransactions(address, activeChain));
      if (result.status === 'success' && address) {
        fetchBalanceForAddress(address, activeChain);
        fetchTokenBalancesForAddress(address, activeChain);
      }
      return result;
    },
    [activeChain, address, fetchBalanceForAddress, fetchTokenBalancesForAddress]
  );

  return (
    <WalletContext.Provider
      value={{
        hasWallet,
        isLocked,
        address,
        walletName,
        networkLabel,
        isLoading,
        error,

        // Ethereum connectivity
        activeChain,
        balance,
        rawBalance,
        formattedBalance,
        isFetchingBalance,
        balanceError,
        chainId,
        blockNumber,
        isOnline,

        // ERC-20 token support
        tokenBalances,

        // Transaction signing & broadcasting
        sendEth,
        sendErc20,
        isSending,
        sendError,
        transactions,
        waitForConfirmation,

        setHasWallet,
        setWalletName,
        setNetworkLabel,
        setActiveChain,
        refreshBalance,
        verifyNetwork,

        signOut,
        createWallet,
        restoreWallet,
        importWallet,
        backupWallet,
        lockWallet,
        unlockWallet,
        getRecoveryPhrase,
        refreshStatus,
      }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWalletState(): WalletContextType {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWalletState must be used within a WalletProvider');
  }
  return context;
}

/** Ask before signing out: without a backup the wallet cannot be recovered. */
export function confirmSignOut(onConfirm: () => void) {
  const title = 'Sign out?';
  const message =
    'Make sure your recovery phrase is backed up. Without it you will lose access to this wallet.';
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign Out', style: 'destructive', onPress: onConfirm },
  ]);
}
