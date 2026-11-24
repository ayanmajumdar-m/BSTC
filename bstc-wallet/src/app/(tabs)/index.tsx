import React, { useCallback } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  BodyText,
  Icon,
  IconButton,
  Screen,
  SegmentedControlRow,
  TokenRow,
} from '@/components/ui';
import { PortfolioHeader } from '@/components/wallet/PortfolioHeader';
import { RecentActivity } from '@/components/wallet/RecentActivity';
import {
  NetworkFilter,
  WalletSelector,
} from '@/components/wallet/WalletSelector';
import { QuickAction } from '@/components/ui/QuickAction';
import { usePortfolio } from '@/hooks/usePortfolio';
import { useWalletState } from '@/state/wallet-state';
import { colors, icons, radii, spacing, typography } from '@/theme';

/**
 * Wallet Home — Stitch screen
 * projects/.../screens/153903b99e1347c09326b7b922b6e6df
 */
export default function WalletHomeScreen() {
  const router = useRouter();
  const portfolio = usePortfolio();
  const { walletName, refreshBalance, isFetchingBalance } = useWalletState();

  const goHistory = useCallback(() => {
    router.navigate('/history');
  }, [router]);

  return (
    <Screen
      scroll
      tabBarInset
      contentContainerStyle={styles.content}
      scrollProps={{
        refreshControl: (
          <RefreshControl
            refreshing={isFetchingBalance}
            onRefresh={refreshBalance}
            tintColor={colors.primary}
          />
        ),
      }}>
      {/* Header: wallet selector · network · QR */}
      <View style={styles.header}>
        <WalletSelector
          name={walletName || portfolio.walletName}
          onPress={() => router.push('/settings/wallet-management')}
        />
        <View style={styles.headerRight}>
          <NetworkFilter
            label={portfolio.networkLabel}
            onPress={() => router.push('/settings/network-management')}
          />
          <IconButton
            accessibilityLabel="Scan QR code"
            size={38}
            shape="circle"
            onPress={() => router.push('/qr')}
            icon={
              <Icon name={icons.qrScanner} size={20} color={colors.textPrimary} />
            }
          />
        </View>
      </View>

      <PortfolioHeader
        totalBalance={portfolio.totalBalance}
        changeLabel={portfolio.changeLabel}
        hidden={portfolio.balanceHidden}
        onToggleVisibility={portfolio.toggleBalanceVisibility}
      />

      {portfolio.balanceError ? (
        <View style={styles.errorBanner}>
          <Icon name={icons.warning} size={16} color={colors.warning} />
          <BodyText style={styles.errorBannerText}>{portfolio.balanceError}</BodyText>
        </View>
      ) : null}

      {/* Quick actions */}
      <View style={styles.actions}>
        <QuickAction
          label="Send"
          icon={icons.send}
          onPress={() => router.push({ pathname: '/token/select', params: { target: 'send' } })}
        />
        <QuickAction
          label="Receive"
          icon={icons.receive}
          onPress={() => router.push({ pathname: '/token/select', params: { target: 'receive' } })}
        />
        <QuickAction
          label="Buy"
          icon={icons.buy}
          iconSize={22}
          disabled
          onPress={() => router.push('/buy')}
        />
        <QuickAction
          label="Swap"
          icon={icons.swap}
          disabled
          onPress={() => router.push('/swap')}
        />
      </View>

      {/* Asset tabs + token list */}
      <View style={styles.assets}>
        <View style={styles.assetTabs}>
          <SegmentedControlRow
            segments={[
              { key: 'tokens', label: 'Tokens' },
              { key: 'nfts', label: 'NFTs' },
              { key: 'defi', label: 'DeFi' },
            ]}
            value={portfolio.assetTab}
            onChange={portfolio.setAssetTab}
          />
        </View>

        {portfolio.assetTab === 'tokens' ? (
          <View style={styles.tokenList}>
            {portfolio.tokens.length > 0 ? (
              portfolio.tokens.map((token) => (
                <TokenRow
                  key={token.id}
                  token={token}
                  onPress={() => router.push(`/token/${token.id}`)}
                />
              ))
            ) : (
              <View style={styles.emptyTab}>
                <BodyText style={styles.emptyText}>
                  {portfolio.walletName === 'No Wallet'
                    ? 'No wallet active'
                    : 'No tokens found on this network'}
                </BodyText>
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Manage Tokens"
              onPress={() => router.push('/token/manage')}
              style={({ pressed }) => [
                styles.manageBtn,
                pressed && styles.managePressed,
              ]}>
              <Icon name={icons.manage} size={18} color={colors.outline} />
              <BodyText weight="600" style={styles.manageLabel}>
                Manage Tokens
              </BodyText>
            </Pressable>
          </View>
        ) : (
          <View style={styles.emptyTab}>
            <BodyText style={styles.emptyText}>
              {portfolio.assetTab === 'nfts'
                ? 'No NFTs yet'
                : 'No DeFi positions yet'}
            </BodyText>
          </View>
        )}
      </View>

      <RecentActivity
        items={portfolio.recentActivity}
        onViewAll={goHistory}
        onItemPress={(id) => router.push(`/history/${id}`)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerRight: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(240, 185, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(240, 185, 11, 0.3)',
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.xs,
  },
  errorBannerText: {
    ...typography.bodySecondary,
    color: colors.warning,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xs,
  },
  assets: {
    gap: spacing.md,
  },
  assetTabs: {
    paddingHorizontal: spacing.xs,
  },
  tokenList: {
    gap: spacing.xs,
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceContainer,
  },
  managePressed: {
    opacity: 0.8,
  },
  manageLabel: {
    ...typography.bodySecondary,
    color: colors.outline,
    letterSpacing: 0.2,
  },
  emptyTab: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.xl,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  emptyText: {
    ...typography.bodySecondary,
    color: colors.outline,
  },
});
