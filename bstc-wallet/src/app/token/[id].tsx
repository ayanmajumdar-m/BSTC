import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  Badge,
  BodyText,
  Button,
  Card,
  HeadlineText,
  Icon,
  IconButton,
  MonoText,
  PrimaryButton,
  Screen,
  ScreenHeader,
  SecondaryButton,
  TransactionRow,
} from '@/components/ui';
import { getTokenDetail } from '@/services/mockWallet';
import { SEPOLIA_USDC_ADDRESS } from '@/config/tokens';
import { useWalletState } from '@/state/wallet-state';
import { colors, icons, radii, spacing, typography } from '@/theme';

export default function TokenDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const token = getTokenDetail(id);
  const {
    hasWallet,
    isLocked,
    formattedBalance,
    activeChain,
    tokenBalances,
    transactions,
  } = useWalletState();

  const isSepolia = activeChain === 'sepolia';
  const isSepoliaUsdc =
    (id === 'sepolia-usdc' || id === 'usdc' || token.id === 'usdc') && isSepolia;
  const isConnectedSepoliaUsdc = isSepoliaUsdc && hasWallet && !isLocked;
  const sepoliaUsdcBalance = tokenBalances['usdc-sepolia']?.formatted ?? '0.00';

  const isEth = !isSepoliaUsdc && (id === 'eth' || id === 'sepolia-eth' || token.id === 'eth');
  const isConnectedEth = isEth && hasWallet && !isLocked;

  const isSupportedOnActiveChain = isConnectedEth || isConnectedSepoliaUsdc;

  const displayBalanceRaw = isConnectedEth
    ? formattedBalance
    : isConnectedSepoliaUsdc
    ? sepoliaUsdcBalance
    : '0.00';

  const displaySymbol =
    isConnectedEth && isSepolia
      ? 'SepoliaETH'
      : isConnectedSepoliaUsdc
      ? 'USDC'
      : token.symbol;

  const displayName = isConnectedSepoliaUsdc
    ? 'USD Coin'
    : isConnectedEth && isSepolia
    ? 'Sepolia Ether'
    : token.name;

  const displayNetwork = isConnectedEth
    ? isSepolia
      ? 'Sepolia'
      : 'Mainnet'
    : isConnectedSepoliaUsdc
    ? 'Sepolia'
    : isSepolia
    ? 'Sepolia'
    : 'Mainnet';

  const displayBalanceUsd = isConnectedEth
    ? activeChain === 'sepolia'
      ? '$0.00'
      : ((parseFloat(formattedBalance) || 0) * 3450.2).toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD',
        })
    : isConnectedSepoliaUsdc
    ? ((parseFloat(sepoliaUsdcBalance) || 0) * 1.0).toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
      })
    : '$0.00';

  const contractAddress = isConnectedSepoliaUsdc
    ? SEPOLIA_USDC_ADDRESS
    : token.contractAddress;

  const [copied, setCopied] = useState(false);

  const handleCopyContract = () => {
    Clipboard.setStringAsync(contractAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const truncatedContract =
    contractAddress.length > 14
      ? `${contractAddress.slice(0, 5)}...${contractAddress.slice(-4)}`
      : contractAddress;

  const relevantTransactions = (transactions ?? [])
    .filter((tx) => {
      if (isConnectedSepoliaUsdc) {
        return tx.tokenSymbol === 'USDC' || tx.tokenAddress?.toLowerCase() === SEPOLIA_USDC_ADDRESS.toLowerCase();
      }
      if (isConnectedEth) {
        return !tx.tokenSymbol;
      }
      return false;
    })
    .map((tx) => {
      const isTokenTx = Boolean(tx.tokenSymbol && tx.tokenAmount);
      const title = isTokenTx
        ? `Sent ${tx.tokenSymbol}`
        : `Sent ${tx.chainKey === 'sepolia' ? 'SepoliaETH' : 'Ethereum'}`;
      const primaryAmount = isTokenTx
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

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      {/* Top App Bar Header */}
      <ScreenHeader
        title={displayName}
        onBack={() => router.back()}
        right={
          <View style={styles.headerRight}>
            <View style={styles.networkBadgeWrap}>
              <BodyText weight="600" style={styles.networkBadgeText}>
                {displayNetwork}
              </BodyText>
            </View>
            <IconButton
              accessibilityLabel="Open explorer"
              size={40}
              variant="ghost"
              icon={
                <Icon name={icons.openInNew} size={18} color={colors.outline} />
              }
            />
          </View>
        }
      />

      {/* Hero Balance & Live Price */}
      <View style={styles.hero}>
        <View style={styles.iconCircle}>
          <HeadlineText
            weight="700"
            style={[
              styles.glyph,
              { color: isConnectedSepoliaUsdc ? '#2775CA' : token.iconColor },
            ]}>
            {isConnectedSepoliaUsdc ? '$' : isConnectedEth ? 'Ξ' : token.iconGlyph}
          </HeadlineText>
          {displayNetwork ? (
            <View style={styles.miniBadge}>
              <BodyText weight="700" style={styles.miniBadgeText}>
                {displayNetwork}
              </BodyText>
            </View>
          ) : null}
        </View>

        <BodyText style={styles.balanceCaption}>
          {displayName} Balance
        </BodyText>

        <View style={styles.balanceRow}>
          <HeadlineText weight="700" style={styles.balanceAmount}>
            {displayBalanceRaw}
          </HeadlineText>
          <HeadlineText weight="600" style={styles.balanceSymbol}>
            {displaySymbol}
          </HeadlineText>
        </View>

        <MonoText weight="600" style={styles.fiatAmount}>
          {displayBalanceUsd}{' '}
          <BodyText style={styles.fiatUnit}>USD</BodyText>
        </MonoText>

        {/* Live Price Pill */}
        <View style={styles.pricePill}>
          <BodyText style={styles.pricePillLabel}>
            1 {token.symbol} =
          </BodyText>
          <MonoText weight="500" style={styles.pricePillValue}>
            {token.priceLabel}
          </MonoText>
          {token.changeLabel ? (
            <View style={styles.changeChip}>
              <Icon
                name={
                  token.changePositive ? icons.trendingUp : icons.trendingDown
                }
                size={14}
                color={token.changePositive ? colors.success : colors.error}
              />
              <MonoText
                weight="600"
                style={[
                  styles.changeChipText,
                  {
                    color: token.changePositive
                      ? colors.success
                      : colors.error,
                  },
                ]}>
                {token.changeLabel}
              </MonoText>
            </View>
          ) : null}
        </View>
      </View>

      {/* Primary Action Buttons (Send / Receive) */}
      <View style={styles.actionRow}>
        <PrimaryButton
          label="Send"
          icon={<Icon name={icons.northEast} size={18} color="#FFFFFF" />}
          style={styles.actionBtn}
          disabled={!isSupportedOnActiveChain}
          onPress={() =>
            router.push({
              pathname: '/send',
              params: {
                tokenId: isConnectedSepoliaUsdc
                  ? 'sepolia-usdc'
                  : isSepolia
                  ? 'sepolia-eth'
                  : 'eth',
              },
            })
          }
        />
        <SecondaryButton
          label="Receive"
          icon={
            <Icon
              name={icons.receive}
              size={18}
              color={colors.textPrimary}
            />
          }
          style={styles.actionBtn}
          onPress={() =>
            router.push({
              pathname: '/receive',
              params: {
                tokenId: isConnectedSepoliaUsdc
                  ? 'sepolia-usdc'
                  : isSepolia
                  ? 'sepolia-eth'
                  : 'eth',
              },
            })
          }
        />
      </View>

      {!isSupportedOnActiveChain ? (
        <View style={styles.unsupportedCard}>
          <Icon name={icons.info} size={16} color={colors.outline} />
          <BodyText style={styles.unsupportedText}>
            {displayName} is not available on active network ({displayNetwork}).
          </BodyText>
        </View>
      ) : null}

      {/* Quick Stats Bento Card */}
      <Card variant="low" style={styles.statsCard}>
        <View style={styles.statRow}>
          <BodyText style={styles.statLabel}>Market Cap</BodyText>
          <MonoText weight="500" style={styles.statValue}>
            {token.marketCap}
          </MonoText>
        </View>

        <View style={styles.statRow}>
          <BodyText style={styles.statLabel}>24h High / Low</BodyText>
          <View style={styles.highLowWrap}>
            <MonoText weight="500" style={styles.highVal}>
              {token.high24h}
            </MonoText>
            <BodyText style={styles.highLowSlash}>/</BodyText>
            <MonoText weight="500" style={styles.lowVal}>
              {token.low24h}
            </MonoText>
          </View>
        </View>

        <View style={styles.statRow}>
          <BodyText style={styles.statLabel}>Network Protocol</BodyText>
          <View style={styles.protocolWrap}>
            <View style={styles.greenDot} />
            <BodyText style={styles.protocolText}>{token.protocol}</BodyText>
          </View>
        </View>

        <View style={[styles.statRow, styles.lastStatRow]}>
          <BodyText style={styles.statLabel}>Contract Address</BodyText>
          <Pressable
            onPress={handleCopyContract}
            accessibilityRole="button"
            accessibilityLabel="Copy contract address"
            style={({ pressed }) => [
              styles.copyContractBtn,
              pressed && styles.copyContractPressed,
            ]}>
            <MonoText style={styles.contractAddress}>
              {copied ? 'Copied!' : truncatedContract}
            </MonoText>
            <Icon
              name={copied ? icons.check : icons.copy}
              size={14}
              color={copied ? colors.success : colors.outline}
            />
          </Pressable>
        </View>
      </Card>

      {/* Recent Transactions Section */}
      <View style={styles.recentSection}>
        <View style={styles.sectionHeader}>
          <HeadlineText weight="700" style={styles.sectionTitle}>
            Recent Transactions
          </HeadlineText>
          <Pressable
            onPress={() => router.navigate('/history')}
            accessibilityRole="button"
            accessibilityLabel="View all transactions">
            <BodyText weight="500" style={styles.viewAllText}>
              View All
            </BodyText>
          </Pressable>
        </View>

        <View style={styles.txList}>
          {relevantTransactions.length > 0 ? (
            relevantTransactions.map((tx) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                onPress={() => router.push(`/history/${tx.id}`)}
              />
            ))
          ) : (
            <View style={styles.emptyTxWrap}>
              <BodyText style={styles.emptyTxText}>
                No recent transactions for {displayName}
              </BodyText>
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  networkBadgeWrap: {
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  networkBadgeText: {
    ...typography.caption,
    fontSize: 11,
    color: colors.outline,
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    position: 'relative',
  },
  glyph: {
    fontSize: 26,
    lineHeight: 32,
  },
  miniBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: colors.surfaceHighest,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  miniBadgeText: {
    fontSize: 10,
    lineHeight: 12,
    color: colors.cyan,
    letterSpacing: 0.5,
  },
  balanceCaption: {
    ...typography.bodyDefault,
    color: colors.outline,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    marginTop: 4,
  },
  balanceAmount: {
    ...typography.displayBalanceMobile,
    fontFamily: typography.dataMono.fontFamily,
    color: colors.textPrimary,
  },
  balanceSymbol: {
    ...typography.sectionTitle,
    color: colors.outline,
  },
  fiatAmount: {
    ...typography.bodyDefault,
    fontWeight: '600',
    color: colors.cyan,
    marginTop: 2,
  },
  fiatUnit: {
    ...typography.caption,
    color: colors.outline,
    fontWeight: '400',
  },
  pricePill: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  pricePillLabel: {
    ...typography.caption,
    color: colors.outline,
  },
  pricePillValue: {
    ...typography.dataMonoSm,
    color: colors.textPrimary,
  },
  changeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(14, 203, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(14, 203, 129, 0.2)',
  },
  changeChipText: {
    fontSize: 11,
    lineHeight: 14,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionBtn: {
    flex: 1,
    height: 48,
  },
  statsCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(68, 70, 85, 0.2)',
  },
  lastStatRow: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  statLabel: {
    ...typography.caption,
    color: colors.outline,
  },
  statValue: {
    ...typography.dataMono,
    color: colors.textPrimary,
  },
  highLowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  highVal: {
    ...typography.dataMonoSm,
    color: colors.success,
  },
  highLowSlash: {
    ...typography.caption,
    color: colors.outline,
    marginHorizontal: 4,
  },
  lowVal: {
    ...typography.dataMonoSm,
    color: colors.error,
  },
  protocolWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  protocolText: {
    ...typography.bodySecondary,
    color: colors.textPrimary,
  },
  copyContractBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  copyContractPressed: {
    backgroundColor: colors.surfaceHigh,
  },
  contractAddress: {
    ...typography.dataMonoSm,
    color: colors.cyan,
  },
  recentSection: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
  },
  viewAllText: {
    ...typography.bodySecondary,
    color: colors.primaryTint,
  },
  txList: {
    gap: spacing.sm,
  },
  unsupportedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(132, 142, 156, 0.1)',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  unsupportedText: {
    ...typography.bodySecondary,
    color: colors.outline,
    flex: 1,
  },
  emptyTxWrap: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainer,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  emptyTxText: {
    ...typography.bodySecondary,
    color: colors.outline,
  },
});
