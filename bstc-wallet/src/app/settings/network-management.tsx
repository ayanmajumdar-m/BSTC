import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  BodyText,
  Card,
  Icon,
  IconButton,
  Screen,
  ScreenHeader,
  Toggle,
} from '@/components/ui';
import { ChainKey } from '@/config/rpc';
import { useWalletState } from '@/state/wallet-state';
import { colors, icons, radii, spacing, typography } from '@/theme';

type NetworkItem = {
  id: string;
  chainKey?: ChainKey;
  name: string;
  subtitle: string;
  symbol: string;
  color: string;
  enabled: boolean;
  supported: boolean;
};

const INITIAL_NETWORKS: NetworkItem[] = [
  {
    id: 'eth',
    chainKey: 'mainnet',
    name: 'Ethereum',
    subtitle: 'ETH • Mainnet (Chain ID 1)',
    symbol: 'Ξ',
    color: colors.ethereum,
    enabled: true,
    supported: true,
  },
  {
    id: 'sepolia',
    chainKey: 'sepolia',
    name: 'Sepolia',
    subtitle: 'SepoliaETH • Testnet (Chain ID 11155111)',
    symbol: 'Ξ',
    color: colors.cyan,
    enabled: true,
    supported: true,
  },
  {
    id: 'btc',
    name: 'Bitcoin',
    subtitle: 'BTC • Unsupported in this build',
    symbol: '₿',
    color: colors.bitcoin,
    enabled: false,
    supported: false,
  },
  {
    id: 'sol',
    name: 'Solana',
    subtitle: 'SOL • Unsupported in this build',
    symbol: 'S',
    color: colors.solana,
    enabled: false,
    supported: false,
  },
  {
    id: 'bnb',
    name: 'BNB Smart Chain',
    subtitle: 'BNB • Unsupported in this build',
    symbol: 'B',
    color: colors.warning,
    enabled: false,
    supported: false,
  },
  {
    id: 'poly',
    name: 'Polygon',
    subtitle: 'POL • Unsupported in this build',
    symbol: 'P',
    color: colors.polygon,
    enabled: false,
    supported: false,
  },
];

export default function NetworkManagementScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const manageOnly = mode === 'manage';
  const { networkLabel, setActiveChain, activeChain } = useWalletState();
  const [networks, setNetworks] = useState<NetworkItem[]>(INITIAL_NETWORKS);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  const toggleNetwork = (id: string) => {
    setNetworks((prev) =>
      prev.map((net) =>
        net.id === id && net.supported ? { ...net, enabled: !net.enabled } : net
      )
    );
  };

  const handleSelectNetwork = (net: NetworkItem) => {
    if (manageOnly) return;
    if (!net.supported || !net.chainKey) {
      setWarningMessage(`${net.name} is not supported. Only Ethereum Mainnet and Sepolia are active.`);
      setTimeout(() => setWarningMessage(null), 3000);
      return;
    }
    setActiveChain(net.chainKey);
    router.back();
  };

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Network Management"
        onBack={() => router.back()}
        right={
          <IconButton
            accessibilityLabel="Network information"
            size={36}
            variant="ghost">
            <Icon name={icons.info} size={20} color={colors.outline} />
          </IconButton>
        }
      />

      <View style={styles.subtitleWrap}>
        <BodyText style={styles.subtitle}>
          Choose the active network for your wallet. Ethereum Mainnet and Sepolia Testnet are connected via real RPC endpoints.
        </BodyText>
      </View>

      {warningMessage ? (
        <View style={styles.warningCard}>
          <Icon name={icons.warning} size={16} color={colors.warning} />
          <BodyText style={styles.warningText}>{warningMessage}</BodyText>
        </View>
      ) : null}

      <Card variant="low" padding="none" style={styles.cardGroup}>
        {networks.map((net, index) => {
          const isSelected =
            (net.chainKey === 'mainnet' && (activeChain === 'mainnet' || networkLabel === 'Ethereum')) ||
            (net.chainKey === 'sepolia' && (activeChain === 'sepolia' || networkLabel === 'Sepolia'));

          return (
            <View key={net.id}>
              {index > 0 ? <View style={styles.divider} /> : null}
              <Pressable
                accessibilityRole="button"
                onPress={() => handleSelectNetwork(net)}
                style={({ pressed }) => [
                  styles.networkRow,
                  pressed && styles.rowPressed,
                  isSelected && styles.rowSelected,
                  !net.supported && styles.rowDisabled,
                ]}>
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      { borderColor: net.color },
                      !net.supported && { opacity: 0.5 },
                    ]}>
                    <BodyText weight="700" style={[styles.symbolText, { color: net.color }]}>
                      {net.symbol}
                    </BodyText>
                  </View>
                  <View style={styles.rowMeta}>
                    <View style={styles.nameRow}>
                      <BodyText
                        weight="600"
                        style={[
                          styles.networkName,
                          !net.supported && { color: colors.outline },
                        ]}>
                        {net.name}
                      </BodyText>
                      {isSelected ? (
                        <View style={styles.activePill}>
                          <BodyText weight="600" style={styles.activeText}>
                            Active
                          </BodyText>
                        </View>
                      ) : !net.supported ? (
                        <View style={styles.unsupportedPill}>
                          <BodyText weight="600" style={styles.unsupportedText}>
                            Unsupported
                          </BodyText>
                        </View>
                      ) : null}
                    </View>
                    <BodyText style={styles.networkSub}>{net.subtitle}</BodyText>
                  </View>
                </View>

                {net.supported ? (
                  <Toggle
                    value={net.enabled}
                    onValueChange={() => toggleNetwork(net.id)}
                    accessibilityLabel={`Toggle ${net.name} network`}
                  />
                ) : (
                  <Icon name={icons.block} size={18} color={colors.outline} />
                )}
              </Pressable>
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  subtitleWrap: {
    marginTop: -spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  subtitle: {
    ...typography.bodyCompact,
    color: colors.outline,
    lineHeight: 20,
  },
  cardGroup: {
    overflow: 'hidden',
  },
  networkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
  },
  rowPressed: {
    backgroundColor: colors.surfaceContainer,
  },
  rowSelected: {
    backgroundColor: 'rgba(35, 74, 213, 0.08)',
  },
  rowDisabled: {
    opacity: 0.6,
  },
  unsupportedPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: 'rgba(132, 142, 156, 0.12)',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  unsupportedText: {
    ...typography.caption,
    fontSize: 10,
    color: colors.outline,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(240, 185, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(240, 185, 11, 0.3)',
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  warningText: {
    ...typography.bodySecondary,
    color: colors.warning,
    flex: 1,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  symbolText: {
    fontSize: 16,
  },
  rowMeta: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  networkName: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  activePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: 'rgba(0, 198, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0, 198, 255, 0.3)',
  },
  activeText: {
    ...typography.caption,
    fontSize: 10,
    color: colors.cyan,
  },
  networkSub: {
    ...typography.caption,
    color: colors.outline,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
});
