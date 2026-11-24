import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  BodyText,
  Card,
  EmptyState,
  HeadlineText,
  Icon,
  MonoText,
  PrimaryButton,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { QRCodeView } from '@/components/wallet/QRCodeView';
import { getTokenDetail } from '@/services/mockWallet';
import { useWalletState } from '@/state/wallet-state';
import { colors, icons, radii, spacing, typography } from '@/theme';

export default function ReceiveScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tokenId?: string }>();
  const token = getTokenDetail(params.tokenId);
  const { address, activeChain, hasWallet, isLocked, unlockWallet } = useWalletState();
  const displayAddress = address || '';

  const isSepolia = activeChain === 'sepolia';
  const isUsdc = params.tokenId === 'sepolia-usdc' || params.tokenId === 'usdc';
  const tokenName = isUsdc
    ? 'USD Coin'
    : isSepolia
    ? 'Sepolia Ether'
    : token.name;
  const tokenSymbol = isUsdc
    ? 'USDC'
    : isSepolia && token.id === 'eth'
    ? 'SepoliaETH'
    : token.symbol;
  const tokenGlyph = isUsdc ? '$' : isSepolia || token.id === 'eth' ? 'Ξ' : token.iconGlyph;
  const tokenColor = isUsdc ? '#2775CA' : token.iconColor;

  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!displayAddress) return;
    Clipboard.setStringAsync(displayAddress);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  if (!hasWallet || isLocked || !displayAddress) {
    return (
      <Screen scroll contentContainerStyle={styles.content}>
        <ScreenHeader title="Receive" onBack={() => router.back()} />
        <EmptyState
          icon={icons.wallet}
          title={isLocked ? 'Wallet Locked' : 'No Active Wallet'}
          message={
            isLocked
              ? 'Please unlock your wallet to view your receiving address.'
              : 'Create or import a wallet to view your receiving address.'
          }
        />
        {isLocked ? (
          <PrimaryButton
            label="Unlock Wallet"
            onPress={async () => {
              try {
                await unlockWallet();
              } catch (e) {
                console.error('Failed to unlock wallet:', e);
              }
            }}
          />
        ) : (
          <PrimaryButton
            label="Create or Import Wallet"
            onPress={() => router.push('/welcome')}
          />
        )}
      </Screen>
    );
  }

  const networkName = activeChain === 'sepolia' ? 'Sepolia Testnet' : 'Ethereum Mainnet';

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      {/* Top App Bar Header */}
      <ScreenHeader
        title="Receive"
        onBack={() => router.back()}
      />

      {/* Token Selector Card */}
      <Pressable
        onPress={() =>
          router.push({
            pathname: '/token/select',
            params: { target: 'receive' },
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`Change asset: current ${tokenName}`}
        style={({ pressed }) => [
          styles.tokenCard,
          pressed && styles.tokenCardPressed,
        ]}>
        <View style={styles.tokenLeft}>
          <View style={styles.tokenIcon}>
            <HeadlineText
              weight="700"
              style={[styles.tokenGlyph, { color: tokenColor }]}>
              {tokenGlyph}
            </HeadlineText>
          </View>
          <View style={styles.tokenMeta}>
            <View style={styles.tokenNameRow}>
              <HeadlineText weight="700" style={styles.tokenName}>
                {tokenName}
              </HeadlineText>
            </View>
            <BodyText style={styles.tokenSubtitle}>
              Network: {networkName}
            </BodyText>
          </View>
        </View>
        <Icon name={icons.unfoldMore} size={20} color={colors.outline} />
      </Pressable>

      <Card variant="low" style={styles.qrCard}>
        <View style={styles.qrContainer}>
          <QRCodeView value={displayAddress || '0x'} size={248} badgeText="BSTC" />
        </View>
        <MonoText style={styles.addressText}>{displayAddress}</MonoText>
      </Card>

      <View style={styles.actionRow}>
        <PrimaryButton
          label={copied ? 'Copied!' : 'Copy Address'}
          icon={
            <Icon
              name={copied ? icons.check : icons.copy}
              size={18}
              color="#FFFFFF"
            />
          }
          onPress={handleCopy}
          style={styles.actionBtn}
        />
        <PrimaryButton
          label="Share"
          icon={<Icon name={icons.share} size={18} color="#FFFFFF" />}
          onPress={() => {
            if (displayAddress) {
              Share.share({ message: `My ${tokenSymbol} address: ${displayAddress}` }).catch(handleCopy);
            }
          }}
          style={styles.actionBtn}
        />
      </View>

      {/* Copy Toast Feedback */}
      {copied ? (
        <View style={styles.toast}>
          <Icon name={icons.checkCircle} size={16} color={colors.success} />
          <BodyText style={styles.toastText}>
            Address copied to clipboard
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
  tokenCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: colors.surfaceContainer,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  tokenCardPressed: {
    backgroundColor: colors.surfaceElevated,
  },
  tokenLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  tokenIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenGlyph: {
    fontSize: 16,
    lineHeight: 20,
  },
  tokenMeta: {
    flex: 1,
    gap: 2,
  },
  tokenNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tokenName: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  tokenSubtitle: {
    ...typography.caption,
    color: colors.outline,
  },
  qrCard: {
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.md,
  },
  qrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  addressText: {
    width: '100%',
    fontSize: 13,
    lineHeight: 18,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionBtn: {
    flex: 1,
    height: 48,
  },
  toast: {
    position: 'absolute',
    top: 70,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceHighest,
    borderWidth: 1,
    borderColor: 'rgba(14, 203, 129, 0.4)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radii.full,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    ...typography.caption,
    fontWeight: '500',
    color: colors.textPrimary,
  },
});
