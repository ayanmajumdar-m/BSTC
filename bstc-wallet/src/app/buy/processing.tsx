import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  EmptyState,
  Screen,
  ScreenHeader,
  SecondaryButton,
} from '@/components/ui';
import { icons, spacing } from '@/theme';

export default function BuyProcessingScreen() {
  const router = useRouter();

  const handleBack = () => {
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace('/');
  };

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <ScreenHeader title="Buy Crypto" onBack={handleBack} />
      <View style={styles.emptyWrap}>
        <EmptyState
          icon={icons.buy}
          title="Purchases Unavailable"
          message="Fiat purchase flows are currently disabled. Please use an external exchange to acquire crypto assets."
        />
        <SecondaryButton
          label="Back to Wallet"
          onPress={handleBack}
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
