import { useMemo, useState } from 'react';

import type { TokenRowData } from '@/components/ui/TokenRow';
import type { TransactionRowData } from '@/components/ui/TransactionRow';
import {
  getSettingsProfile,
  PortfolioSnapshot,
  SettingsProfile,
} from '@/services/mockWallet';
import { useWalletState } from '@/state/wallet-state';
import { colors } from '@/theme';

/** Local UI-facing portfolio data with live blockchain state for connected wallet. */
export function usePortfolio(): PortfolioSnapshot & {
  balanceHidden: boolean;
  toggleBalanceVisibility: () => void;
  assetTab: string;
  setAssetTab: (tab: string) => void;
  isFetchingBalance: boolean;
  balanceError: string | null;
  activeChain: string;
} {
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [assetTab, setAssetTab] = useState('tokens');

  const {
    hasWallet,
    isLocked,
    formattedBalance,
    activeChain,
    networkLabel,
    walletName,
    isFetchingBalance,
    balanceError,
    tokenBalances,
    transactions,
  } = useWalletState();

  const realPortfolio = useMemo<PortfolioSnapshot>(() => {
    const currentWalletName = walletName || (hasWallet ? 'Main Wallet' : 'No Wallet');
    const currentNetworkLabel =
      networkLabel || (activeChain === 'sepolia' ? 'Sepolia' : 'Ethereum');

    const recentActivity: TransactionRowData[] = (transactions ?? []).slice(0, 5).map((tx) => {
      const isToken = Boolean(tx.tokenSymbol && tx.tokenAmount);
      const title = isToken
        ? `Sent ${tx.tokenSymbol}`
        : `Sent ${tx.chainKey === 'sepolia' ? 'SepoliaETH' : 'Ethereum'}`;
      const primaryAmount = isToken
        ? `-${tx.tokenAmount} ${tx.tokenSymbol}`
        : `-${tx.amountEth} ETH`;

      return {
        id: tx.id || tx.txHash || `tx-${tx.nonce}`,
        kind: 'sent' as const,
        title,
        subtitle: `${tx.chainKey === 'sepolia' ? 'Sepolia' : 'Mainnet'} • ${tx.to.slice(0, 6)}...${tx.to.slice(-4)}`,
        primaryAmount,
        secondaryAmount:
          tx.status === 'confirmed'
            ? `Confirmed • Block #${tx.blockNumber ?? ''}`
            : tx.status === 'failed'
            ? `Failed • ${tx.errorMessage ?? 'Reverted'}`
            : 'Pending...',
        amountPositive: false,
      };
    });

    if (!hasWallet || isLocked) {
      return {
        walletName: currentWalletName,
        networkLabel: currentNetworkLabel,
        totalBalance: '$0.00',
        changeLabel: '',
        tokens: [],
        recentActivity: [],
      };
    }

    const ethPrice = 3450.2;
    const ethAmount = parseFloat(formattedBalance) || 0;

    let tokens: TokenRowData[] = [];
    let totalUsd = 0;

    if (activeChain === 'sepolia') {
      const ethRow: TokenRowData = {
        id: 'eth',
        name: 'Sepolia ETH',
        symbol: 'SepoliaETH',
        networkBadge: 'Sepolia',
        priceLabel: '$0.00',
        changeLabel: '',
        changePositive: false,
        balanceUsd: '$0.00',
        balanceAmount: `${formattedBalance} SepoliaETH`,
        iconGlyph: 'Ξ',
        iconColor: colors.cyan,
      };

      const usdcBalanceResult = tokenBalances['usdc-sepolia'];
      const usdcAmount = usdcBalanceResult ? usdcBalanceResult.formatted : '0.00';
      const numUsdc = parseFloat(usdcAmount) || 0;
      totalUsd += numUsdc;

      const usdcRow: TokenRowData = {
        id: 'usdc',
        name: 'USD Coin',
        symbol: 'USDC',
        networkBadge: 'Sepolia',
        priceLabel: '$1.00',
        changeLabel: '',
        changePositive: false,
        balanceUsd: numUsdc.toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD',
        }),
        balanceAmount: `${usdcAmount} USDC`,
        iconGlyph: '$',
        iconColor: colors.primary,
      };

      tokens = [ethRow, usdcRow];
    } else {
      // Ethereum Mainnet
      const ethUsd = ethAmount * ethPrice;
      totalUsd += ethUsd;

      const ethRow: TokenRowData = {
        id: 'eth',
        name: 'Ethereum',
        symbol: 'ETH',
        networkBadge: 'Mainnet',
        priceLabel: '$3,450.20',
        changeLabel: '',
        changePositive: false,
        balanceUsd: ethUsd.toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD',
        }),
        balanceAmount: `${formattedBalance} ETH`,
        iconGlyph: 'Ξ',
        iconColor: colors.ethereum,
      };

      tokens = [ethRow];
    }

    const totalBalance = totalUsd.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
    });

    return {
      walletName: currentWalletName,
      networkLabel: currentNetworkLabel,
      totalBalance,
      changeLabel: '',
      tokens,
      recentActivity,
    };
  }, [
    hasWallet,
    isLocked,
    formattedBalance,
    activeChain,
    networkLabel,
    walletName,
    tokenBalances,
    transactions,
  ]);

  return {
    ...realPortfolio,
    balanceHidden,
    toggleBalanceVisibility: () => setBalanceHidden((v) => !v),
    assetTab,
    setAssetTab,
    isFetchingBalance,
    balanceError,
    activeChain,
  };
}

export function useSettingsProfile(): SettingsProfile {
  return useMemo(() => getSettingsProfile(), []);
}
