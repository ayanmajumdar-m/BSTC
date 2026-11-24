import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  BodyText,
  Divider,
  EmptyState,
  Screen,
  ScreenHeader,
  SegmentedControlRow,
  TransactionRow,
  TransactionRowData,
} from '@/components/ui';
import { useWalletState } from '@/state/wallet-state';
import { colors, radii, spacing, typography } from '@/theme';

type DateGroup = {
  date: string;
  items: TransactionRowData[];
};

const FILTER_SEGMENTS = [
  { key: 'all', label: 'All' },
  { key: 'sent', label: 'Sent' },
  { key: 'received', label: 'Received' },
  { key: 'swap', label: 'Swaps' },
];

/**
 * Transaction History screen — Pure real transaction records from wallet state
 */
export default function HistoryScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState('all');
  const { transactions, activeChain } = useWalletState();

  const realTxItems: TransactionRowData[] = (transactions ?? []).map((tx) => {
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

  const allHistory: DateGroup[] =
    realTxItems.length > 0
      ? [{ date: 'Today', items: realTxItems }]
      : [];

  const filteredGroups = allHistory
    .map((group) => {
      if (filter === 'all') return group;
      return {
        date: group.date,
        items: group.items.filter((item) => item.kind === filter),
      };
    })
    .filter((group) => group.items.length > 0);

  return (
    <Screen scroll tabBarInset contentContainerStyle={styles.content}>
      <ScreenHeader title="History" />

      {/* Filter Row */}
      <View style={styles.filterWrap}>
        <SegmentedControlRow
          segments={FILTER_SEGMENTS}
          value={filter}
          onChange={setFilter}
        />
      </View>

      {/* Date-grouped transaction feed */}
      {filteredGroups.length === 0 ? (
        <EmptyState
          icon="history"
          title={realTxItems.length === 0 ? 'No Transactions Yet' : 'No Matching Transactions'}
          message={
            realTxItems.length === 0
              ? `No transactions recorded on ${activeChain === 'sepolia' ? 'Sepolia' : 'Ethereum'}.`
              : 'No activity matching the selected filter.'
          }
        />
      ) : (
        <View style={styles.feed}>
          {filteredGroups.map((group) => (
            <View key={group.date} style={styles.group}>
              <BodyText weight="600" style={styles.dateHeader}>
                {group.date}
              </BodyText>
              <View style={styles.groupCard}>
                {group.items.map((tx, idx) => (
                  <View key={tx.id}>
                    {idx > 0 ? <Divider /> : null}
                    <TransactionRow
                      tx={tx}
                      embedded
                      onPress={() => router.push(`/history/${tx.id}`)}
                    />
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}

      {realTxItems.length > 0 ? (
        <View style={styles.footer}>
          <BodyText style={styles.footerText}>
            Showing live on-chain transactions
          </BodyText>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  filterWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feed: {
    gap: spacing.lg,
  },
  group: {
    gap: spacing.xs,
  },
  dateHeader: {
    ...typography.caption,
    color: colors.outline,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    paddingHorizontal: spacing.xs,
    paddingBottom: 2,
  },
  groupCard: {
    backgroundColor: colors.surfaceContainer,
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  footerText: {
    ...typography.caption,
    color: colors.outline,
  },
});
