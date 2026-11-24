import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  BodyText,
  Button,
  Card,
  HeadlineText,
  Icon,
  MonoText,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { useWalletState } from '@/state/wallet-state';
import { colors, icons, radii, spacing, typography } from '@/theme';

export default function BackupConfirmationScreen() {
  const router = useRouter();
  const { getRecoveryPhrase } = useWalletState();
  const [words, setWords] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    getRecoveryPhrase()
      .then((phraseWords) => {
        if (active) setWords(phraseWords);
      })
      .catch((err) => {
        console.error('Failed to load recovery phrase for confirmation:', err);
      });
    return () => {
      active = false;
    };
  }, [getRecoveryPhrase]);

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Verify Phrase"
        onBack={() => router.back()}
        right={
          <View style={styles.stepBadge}>
            <BodyText weight="600" style={styles.stepBadgeText}>
              Step 3 of 3
            </BodyText>
          </View>
        }
      />

      <View style={styles.headerTextWrap}>
        <HeadlineText weight="600" style={styles.title}>
          Verify phrase
        </HeadlineText>
        <BodyText style={styles.subtitle}>
          Check that you saved the words in order.
        </BodyText>
      </View>

      {/* Sequential word grid */}
      <Card variant="low" style={styles.gridCard}>
        <View style={styles.grid}>
          {words.map((word, index) => (
            <View key={index} style={styles.wordPill}>
              <MonoText style={styles.wordIndex}>
                {String(index + 1).padStart(2, '0')}
              </MonoText>
              <MonoText weight="500" style={styles.wordText}>
                {word}
              </MonoText>
            </View>
          ))}
        </View>
      </Card>

      {/* Primary CTA */}
      <View style={styles.footer}>
        <Button
          label="Confirm & Finish"
          variant="primary"
          iconRight={<Icon name={icons.arrowForward} size={18} color={colors.textOnPrimary} />}
          onPress={() => router.replace('/onboarding/account-created')}
          style={styles.primaryBtn}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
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
    color: colors.success,
  },
  headerTextWrap: {
    gap: spacing.xs,
  },
  title: {
    ...typography.screenTitle,
    fontSize: 20,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.bodyCompact,
    color: colors.outline,
    lineHeight: 20,
  },
  gridCard: {
    padding: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  wordPill: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  wordIndex: {
    fontSize: 12,
    color: colors.outline,
    width: 20,
  },
  wordText: {
    fontSize: 14,
    color: colors.textPrimary,
    flex: 1,
  },
  footer: {
    paddingTop: spacing.md,
  },
  primaryBtn: {
    width: '100%',
    minHeight: 50,
  },
});
