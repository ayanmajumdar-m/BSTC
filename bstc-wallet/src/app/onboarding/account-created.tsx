import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  BodyText,
  Button,
  HeadlineText,
  Icon,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { colors, icons, spacing, typography } from '@/theme';
import { useWalletState } from '@/state/wallet-state';

export default function AccountCreatedScreen() {
  const router = useRouter();
  const { setHasWallet } = useWalletState();

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <ScreenHeader title="BSTC Wallet" />

      <View style={styles.heroSection}>
        <View style={styles.successIconOuter}>
          <View style={styles.successIconGlow} />
          <View style={styles.successIconWrap}>
            <Icon name={icons.checkCircle} size={40} color={colors.success} />
          </View>
        </View>

        <HeadlineText weight="600" style={styles.heroTitle}>
          Wallet ready
        </HeadlineText>
        <BodyText style={styles.heroSubtitle}>
          Your wallet is ready to use.
        </BodyText>
      </View>

      <View style={styles.footer}>
        <Button
          label="Continue to Wallet"
          variant="primary"
          iconRight={<Icon name={icons.arrowForward} size={18} color={colors.textOnPrimary} />}
          onPress={() => {
            setHasWallet(true);
            if (router.canDismiss()) { router.dismissAll(); } router.replace('/(tabs)');
          }}
          style={styles.primaryBtn}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  heroSection: {
    alignItems: 'center',
    textAlign: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  successIconOuter: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  successIconGlow: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(14, 203, 129, 0.15)',
  },
  successIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(14, 203, 129, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(14, 203, 129, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    ...typography.screenTitle,
    fontSize: 24,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  heroSubtitle: {
    ...typography.bodyCompact,
    color: colors.outline,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 20,
  },
  footer: {
    paddingTop: spacing.lg,
  },
  primaryBtn: {
    width: '100%',
    minHeight: 50,
  },
});
