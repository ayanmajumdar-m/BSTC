import { useState, useRef, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  BodyText,
  Button,
  Card,
  HeadlineText,
  Icon,
  Input,
  Screen,
  ScreenHeader,
  FeedbackModal,
} from '@/components/ui';
import { colors, icons, radii, spacing, typography } from '@/theme';
import { useWalletState } from '@/state/wallet-state';

export default function RestoreBackupScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [restoring, setRestoring] = useState(false);
  
  const [restoreStatus, setRestoreStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const { restoreWallet } = useWalletState();
  
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleRestore = async () => {
    if (restoring) return; // Prevent duplicate requests
    setRestoring(true);
    setRestoreStatus('idle');
    setErrorMessage('');
    
    try {
      await restoreWallet(password);
      setRestoreStatus('success');
      
      timeoutRef.current = setTimeout(() => {
        setRestoreStatus('idle');
        if (router.canDismiss()) { router.dismissAll(); } router.replace('/(tabs)');
      }, 2500);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(message);
      setRestoreStatus('error');
      
      timeoutRef.current = setTimeout(() => {
        setRestoreStatus('idle');
      }, 3000);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <Screen scroll keyboardAvoiding contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Restore Backup"
        onBack={() => router.back()}
      />

      <View style={styles.headerTextWrap}>
        <HeadlineText weight="600" style={styles.title}>
          Restore wallet
        </HeadlineText>
        <BodyText style={styles.subtitle}>
          Enter your backup password.
        </BodyText>
      </View>

      {/* Detected Backup Card */}
      <Card variant="low" style={styles.backupCard}>
        <View style={styles.backupLeft}>
          <View style={styles.backupIconWrap}>
            <Icon name={icons.cloud} size={22} color={colors.cyan} />
          </View>
          <View style={styles.backupMeta}>
            <BodyText weight="600" style={styles.backupTitle}>
              Personal Vault
            </BodyText>
          </View>
        </View>

        <View style={styles.verifiedBadge}>
          <Icon name={icons.checkCircle} size={20} color={colors.success} />
        </View>
      </Card>

      {/* Password Form */}
      <View style={styles.formSection}>
        <Input
          label="Backup Decryption Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Enter backup password"
          secureTextEntry={!showPassword}
          rightAccessory={
            <Pressable
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
              <Icon
                name={showPassword ? icons.visibilityOff : icons.visibility}
                size={20}
                color={colors.outline}
              />
            </Pressable>
          }
        />
      </View>

      {/* Primary CTA */}
      <View style={styles.footer}>
        <Button
          label={restoring ? 'Restoring...' : 'Restore Wallet'}
          variant="primary"
          loading={restoring}
          disabled={!password && !restoring}
          iconRight={
            !restoring ? (
              <Icon
                name={icons.settingsBackupRestore}
                size={18}
                color={colors.textOnPrimary}
              />
            ) : null
          }
          onPress={handleRestore}
          style={styles.primaryBtn}
        />
      </View>

      <FeedbackModal
        status={restoreStatus}
        message={
          restoreStatus === 'success'
            ? 'Backup restored successfully'
            : `Backup restore failed: ${errorMessage}`
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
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
  backupCard: {
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backupLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  backupIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(0, 198, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 198, 255, 0.2)',
  },
  backupMeta: {
    gap: 2,
  },
  backupTitle: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  verifiedBadge: {
    padding: 2,
  },
  formSection: {
    gap: spacing.sm,
  },
  footer: {
    paddingTop: spacing.md,
  },
  primaryBtn: {
    width: '100%',
    minHeight: 50,
  },
});
