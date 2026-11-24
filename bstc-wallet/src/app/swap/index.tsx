import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  EmptyState,
  Screen,
  ScreenHeader,
  SecondaryButton,
} from '@/components/ui';
import { useWalletState } from '@/state/wallet-state';
import { icons, spacing } from '@/theme';

export default function SwapScreen() {
  const router = useRouter();
  const { networkLabel } = useWalletState();

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <ScreenHeader title="Swap" onBack={() => router.back()} />
      <View style={styles.emptyWrap}>
        <EmptyState
          icon={icons.swap}
          title="Swaps Unavailable"
          message={`Decentralized token swaps are not supported on ${networkLabel} in this build. Please transfer assets directly.`}
        />
        <SecondaryButton
          label="Back to Wallet"
          onPress={() => router.back()}
          style={styles.backBtn}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
  },
  emptyWrap: {
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    width: '100%',
    maxWidth: 240,
  },
});
