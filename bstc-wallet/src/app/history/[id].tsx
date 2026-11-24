import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  Badge,
  BodyText,
  Card,
  EmptyState,
  HeadlineText,
  Icon,
  IconButton,
  MonoText,
  Screen,
  ScreenHeader,
  SecondaryButton,
} from '@/components/ui';
import { useWalletState } from '@/state/wallet-state';
import { colors, icons, radii, spacing, typography } from '@/theme';

export default function TransactionDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions } = useWalletState();
  const tx = (transactions ?? []).find(
    (t) => t.id === id || t.txHash === id || `tx-${t.nonce}` === id
  );

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (field: string, text: string) => {
    Clipboard.setStringAsync(text);
    setCopiedField(field);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  if (!tx) {
    return (
      <Screen scroll contentContainerStyle={styles.content}>
        <ScreenHeader
          title="Transaction Details"
          onBack={() => router.back()}
        />
        <EmptyState
          icon="history"
          title="Transaction Not Found"
          message="This transaction is not available in the local wallet history."
        />
      </Screen>
    );
  }

  const isToken = Boolean(tx.tokenSymbol && tx.tokenAmount);
  const primaryAmount = isToken
    ? `-${tx.tokenAmount} ${tx.tokenSymbol}`
    : `-${tx.amountEth} ETH`;
  const secondaryAmount =
    tx.status === 'confirmed'
      ? `Confirmed • Block #${tx.blockNumber ?? ''}`
      : tx.status === 'failed'
      ? `Failed • ${tx.errorMessage ?? 'Reverted'}`
      : 'Pending on chain...';

  const asset = isToken
    ? tx.tokenSymbol === 'USDC'
      ? 'USD Coin'
      : tx.tokenSymbol!
    : tx.chainKey === 'sepolia'
    ? 'Sepolia ETH'
    : 'Ethereum';
  const assetSymbol = isToken
    ? tx.tokenSymbol!
    : tx.chainKey === 'sepolia'
    ? 'SepoliaETH'
    : 'ETH';
  const network = tx.chainKey === 'sepolia' ? 'Sepolia Testnet' : 'Ethereum Mainnet';
  const explorerUrl =
    tx.chainKey === 'sepolia'
      ? `https://sepolia.etherscan.io/tx/${tx.txHash}`
      : `https://etherscan.io/tx/${tx.txHash}`;

  const iconName = icons.arrowUp;
  const iconBg = 'rgba(246, 70, 93, 0.15)';
  const iconBorder = 'rgba(246, 70, 93, 0.3)';
  const iconColor = colors.error;
  const amountColor = colors.textPrimary;

  const truncate = (val: string) =>
    val.length > 16 ? `${val.slice(0, 8)}...${val.slice(-6)}` : val;

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Transaction Details"
        onBack={() => router.back()}
        right={
          <IconButton
            accessibilityLabel="Share transaction"
            size={36}
            shape="square"
            variant="ghost"
            onPress={() => Linking.openURL(explorerUrl)}
            icon={<Icon name={icons.share} size={18} color={colors.outline} />}
          />
        }
      />

      {/* Hero Section */}
      <View style={styles.hero}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: iconBg, borderColor: iconBorder },
          ]}>
          <Icon name={iconName} size={28} color={iconColor} />
        </View>

        <HeadlineText weight="700" style={[styles.primaryAmt, { color: amountColor }]}>
          {primaryAmount}
        </HeadlineText>

        <MonoText style={styles.secondaryAmt}>{secondaryAmount}</MonoText>

        <View style={styles.badgeWrap}>
          <Badge
            label={tx.status.toUpperCase()}
            tone={
              tx.status === 'confirmed'
                ? 'success'
                : tx.status === 'failed'
                ? 'error'
                : 'warning'
            }
          />
        </View>
      </View>

      {/* Details Bento Card */}
      <Card variant="low" style={styles.detailsCard}>
        {/* Date & Time */}
        <View style={styles.detailRow}>
          <BodyText style={styles.detailLabel}>Date & Time</BodyText>
          <MonoText weight="500" style={styles.detailValue}>
            {new Date(tx.timestamp).toLocaleString()}
          </MonoText>
        </View>

        {/* Asset */}
        <View style={styles.detailRow}>
          <BodyText style={styles.detailLabel}>Asset</BodyText>
          <View style={styles.assetWrap}>
            <BodyText weight="600" style={styles.detailValue}>
              {asset} ({assetSymbol})
            </BodyText>
          </View>
        </View>

        {/* Network */}
        <View style={styles.detailRow}>
          <BodyText style={styles.detailLabel}>Network</BodyText>
          <BodyText weight="500" style={styles.detailValue}>
            {network}
          </BodyText>
        </View>

        {/* From */}
        <View style={styles.detailRow}>
          <BodyText style={styles.detailLabel}>From</BodyText>
          <Pressable
            accessibilityRole="button"
            onPress={() => handleCopy('from', tx.from)}
            style={styles.copyRow}>
            <MonoText style={styles.monoValue}>
              {copiedField === 'from' ? 'Copied!' : truncate(tx.from)}
            </MonoText>
            <Icon
              name={copiedField === 'from' ? icons.check : icons.copy}
              size={14}
              color={copiedField === 'from' ? colors.success : colors.outline}
            />
          </Pressable>
        </View>

        {/* To */}
        <View style={styles.detailRow}>
          <BodyText style={styles.detailLabel}>To</BodyText>
          <Pressable
            accessibilityRole="button"
            onPress={() => handleCopy('to', tx.to)}
            style={styles.copyRow}>
            <MonoText style={styles.monoValue}>
              {copiedField === 'to' ? 'Copied!' : truncate(tx.to)}
            </MonoText>
            <Icon
              name={copiedField === 'to' ? icons.check : icons.copy}
              size={14}
              color={copiedField === 'to' ? colors.success : colors.outline}
            />
          </Pressable>
        </View>

        {/* Nonce */}
        <View style={styles.detailRow}>
          <BodyText style={styles.detailLabel}>Nonce</BodyText>
          <MonoText style={styles.detailValue}>#{tx.nonce}</MonoText>
        </View>

        {/* Block Number */}
        <View style={styles.detailRow}>
          <BodyText style={styles.detailLabel}>Block Number</BodyText>
          <MonoText style={styles.detailValue}>
            {tx.blockNumber ? `#${tx.blockNumber}` : 'Pending'}
          </MonoText>
        </View>

        {/* Transaction Hash */}
        <View style={[styles.detailRow, styles.lastRow]}>
          <BodyText style={styles.detailLabel}>Transaction Hash</BodyText>
          <Pressable
            accessibilityRole="button"
            onPress={() => handleCopy('hash', tx.txHash || '')}
            style={styles.copyRow}>
            <MonoText style={styles.monoValue}>
              {copiedField === 'hash' ? 'Copied!' : truncate(tx.txHash || '')}
            </MonoText>
            <Icon
              name={copiedField === 'hash' ? icons.check : icons.copy}
              size={14}
              color={copiedField === 'hash' ? colors.success : colors.outline}
            />
          </Pressable>
        </View>
      </Card>

      {/* Explorer Action */}
      <View style={styles.actionWrap}>
        <SecondaryButton
          label="View on Block Explorer"
          icon={<Icon name={icons.openInNew} size={18} color={colors.textPrimary} />}
          onPress={() => Linking.openURL(explorerUrl)}
          style={styles.explorerBtn}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  hero: {
    alignItems: 'center',
    gap: 4,
    paddingTop: spacing.xs,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  primaryAmt: {
    ...typography.displayBalanceMobile,
  },
  secondaryAmt: {
    ...typography.dataMono,
    color: colors.outline,
    marginTop: 2,
  },
  badgeWrap: {
    marginTop: spacing.sm,
  },
  detailsCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(68, 70, 85, 0.2)',
  },
  lastRow: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  detailLabel: {
    ...typography.caption,
    color: colors.outline,
  },
  detailValue: {
    ...typography.dataMonoSm,
    color: colors.textPrimary,
  },
  assetWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  copyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  monoValue: {
    ...typography.dataMonoSm,
    color: colors.cyan,
  },
  actionWrap: {
    marginTop: spacing.xs,
  },
  explorerBtn: {
    width: '100%',
    height: 48,
  },
});
