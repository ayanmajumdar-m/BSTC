import { useState } from 'react';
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
import { useWalletState } from '@/state/wallet-state';
import { colors, icons, radii, spacing, typography } from '@/theme';

export default function CreateWalletScreen() {
  const router = useRouter();
  const { createWallet } = useWalletState();
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (creating) return;
    setCreating(true);
    try {
      await createWallet();
      router.push('/onboarding/recovery-phrase');
    } catch (err) {
      console.error('Failed to create wallet:', err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Create Wallet"
        onBack={() => router.back()}
        right={
          <View style={styles.stepBadge}>
            <BodyText weight="600" style={styles.stepBadgeText}>
              Step 1 of 3
            </BodyText>
          </View>
        }
      />

      <View style={styles.heroSection}>
        <View style={styles.heroIconContainer}>
          <Icon name={icons.shield} size={28} color={colors.primaryTint} />
        </View>
        <HeadlineText weight="600" style={styles.heroTitle}>
          Set up your wallet
        </HeadlineText>
        <BodyText style={styles.heroSubtitle}>
          Create a wallet and back up your recovery phrase.
        </BodyText>
      </View>

      <View style={styles.notice}>
        <Icon name={icons.lock} size={18} color={colors.success} />
        <BodyText style={styles.noticeText}>
          Your recovery phrase is the only way to restore access.
        </BodyText>
      </View>

      {/* Footer Actions */}
      <View style={styles.footer}>
        <Button
          label="Create New Wallet"
          variant="primary"
          loading={creating}
          disabled={creating}
          iconRight={<Icon name={icons.arrowForward} size={18} color={colors.textOnPrimary} />}
          onPress={handleCreate}
          style={styles.primaryBtn}
        />
        <Button
          label="Import Existing Wallet"
          variant="ghost"
          onPress={() => router.replace('/onboarding/import')}
          style={styles.secondaryBtn}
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
  stepBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  stepBadgeText: {
    ...typography.caption,
    fontSize: 11,
    color: colors.primaryTint,
  },
  heroSection: {
    alignItems: 'center',
    textAlign: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  heroIconContainer: {
    width: 60,
    height: 60,
    borderRadius: radii.xl,
    backgroundColor: colors.surfaceLow,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  heroTitle: {
    ...typography.screenTitle,
    fontSize: 22,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  heroSubtitle: {
    ...typography.bodyCompact,
    color: colors.outline,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
    lineHeight: 20,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceLow,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  noticeText: {
    flex: 1,
    ...typography.caption,
    color: colors.outline,
    lineHeight: 18,
  },
  footer: {
    gap: spacing.xs,
    paddingTop: spacing.lg,
  },
  primaryBtn: {
    width: '100%',
    minHeight: 50,
  },
  secondaryBtn: {
    width: '100%',
  },
});
