import * as Clipboard from 'expo-clipboard';
import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  BodyText,
  Card,
  EmptyState,
  HeadlineText,
  Icon,
  IconButton,
  MonoText,
  PrimaryButton,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import {
  getPortfolioSnapshot,
  getTokenDetail,
} from '@/services/mockWallet';
import { SEPOLIA_USDC_ADDRESS } from '@/config/tokens';
import { useWalletState } from '@/state/wallet-state';
import { colors, icons, radii, spacing, typography } from '@/theme';

export default function SendScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    tokenId?: string;
    recipient?: string;
  }>();

  const token = getTokenDetail(params.tokenId);
  const {
    hasWallet,
    isLocked,
    formattedBalance,
    activeChain,
    tokenBalances,
    sendEth,
    sendErc20,
    isSending,
    sendError,
    unlockWallet,
  } = useWalletState();
  const isUsdc =
    params.tokenId === 'sepolia-usdc' ||
    params.tokenId === 'usdc' ||
    token.id === 'usdc';
  const isEth =
    !isUsdc &&
    (params.tokenId === 'sepolia-eth' ||
      params.tokenId === 'eth' ||
      token.id === 'eth');
  const isConnectedEth = isEth && hasWallet && !isLocked;
  const isConnectedSepoliaUsdc =
    isUsdc && activeChain === 'sepolia' && hasWallet && !isLocked;

  const usdcInfo = tokenBalances['usdc-sepolia'];
  const liveUsdcFormatted = usdcInfo ? usdcInfo.formatted : '0.00';

  const displaySymbol =
    isConnectedEth && activeChain === 'sepolia'
      ? 'SepoliaETH'
      : isConnectedSepoliaUsdc
      ? 'USDC'
      : token.symbol;

  const tokenName = isConnectedSepoliaUsdc
    ? 'USD Coin'
    : isConnectedEth && activeChain === 'sepolia'
    ? 'Sepolia Ether'
    : token.name;
  const tokenGlyph = isConnectedSepoliaUsdc
    ? '$'
    : isConnectedEth
    ? 'Ξ'
    : token.iconGlyph;
  const tokenColor = isConnectedSepoliaUsdc ? '#2775CA' : token.iconColor;

  const balance = isConnectedEth
    ? parseFloat(formattedBalance) || 0
    : isConnectedSepoliaUsdc
    ? parseFloat(liveUsdcFormatted) || 0
    : 0;

  const displayBalanceAmount = isConnectedEth
    ? `${formattedBalance} ${displaySymbol}`
    : isConnectedSepoliaUsdc
    ? `${liveUsdcFormatted} USDC`
    : `0.00 ${token.symbol}`;

  const displayBalanceUsd = isConnectedEth
    ? activeChain === 'sepolia'
      ? '$0.00'
      : ((parseFloat(formattedBalance) || 0) * 3450.2).toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD',
        })
    : isConnectedSepoliaUsdc
    ? (parseFloat(liveUsdcFormatted) || 0).toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
      })
    : token.balanceUsd;

  const [recipient, setRecipient] = useState(params.recipient ?? '');
  const [amount, setAmount] = useState('');
  const [isUsdMode, setIsUsdMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    if (params.recipient) {
      setRecipient(params.recipient);
    }
  }, [params.recipient]);

  const handlePaste = async () => {
    const text = (await Clipboard.getStringAsync()).trim();
    if (text) {
      setRecipient(text);
      setErrorMsg(null);
    }
  };

  const rate = parseFloat(token.priceLabel.replace(/[^0-9.]/g, '')) || 0;
  const decimals = isUsdMode ? 2 : 6;
  // Amount in token units, whichever unit the user is typing in.
  const cryptoAmount = isUsdMode
    ? rate > 0 ? (parseFloat(amount) || 0) / rate : 0
    : parseFloat(amount) || 0;

  const formatAmount = (value: number, places: number) =>
    value > 0 ? String(parseFloat(value.toFixed(places))) : '';

  const handleMax = () => {
    setAmount(formatAmount(isUsdMode ? balance * rate : balance, decimals));
    setErrorMsg(null);
  };

  // Switch between USD and Crypto, keeping the same value
  const toggleUnit = () => {
    setAmount(formatAmount(isUsdMode ? cryptoAmount : cryptoAmount * rate, isUsdMode ? 6 : 2));
    setIsUsdMode((prev) => !prev);
  };

  const handleAmountChange = (text: string) => {
    const clean = text
      .replace(',', '.')
      .replace(/[^0-9.]/g, '')
      .replace(/(\..*)\./g, '$1');
    const [whole, frac] = clean.split('.');
    setAmount(frac !== undefined ? `${whole}.${frac.slice(0, decimals)}` : whole);
    if (errorMsg) setErrorMsg(null);
  };

  const fiatEquivalent = useMemo(() => {
    const amt = parseFloat(amount) || 0;
    if (isUsdMode) {
      const cryptoAmt = rate > 0 ? (amt / rate).toFixed(4) : '0';
      return `≈ ${cryptoAmt} ${token.symbol}`;
    }
    const usd = (amt * rate).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `≈ $${usd} USD`;
  }, [amount, isUsdMode, rate, token.symbol]);

  const handleContinue = async () => {
    if (sentSuccess || isSending) return;
    if (!recipient.trim()) {
      setErrorMsg('Please enter a recipient address');
      return;
    }
    if (cryptoAmount <= 0) {
      setErrorMsg('Please enter a valid amount');
      return;
    }
    if (cryptoAmount > balance) {
      setErrorMsg(`Insufficient ${token.symbol} balance`);
      return;
    }
    setErrorMsg(null);

    if (isConnectedEth) {
      try {
        await sendEth(recipient.trim(), String(cryptoAmount));
        setSentSuccess(true);
        setTimeout(() => {
          setSentSuccess(false);
          router.replace('/history');
        }, 1800);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setErrorMsg(msg);
      }
    } else if (isConnectedSepoliaUsdc) {
      try {
        await sendErc20(
          SEPOLIA_USDC_ADDRESS,
          recipient.trim(),
          amount.trim() || String(cryptoAmount)
        );
        setSentSuccess(true);
        setTimeout(() => {
          setSentSuccess(false);
          router.replace('/history');
        }, 1800);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setErrorMsg(msg);
      }
    } else {
      setErrorMsg(
        `Transfers for ${token.name} are not supported on ${activeChain === 'sepolia' ? 'Sepolia' : 'Ethereum Mainnet'}.`
      );
    }
  };

  if (!hasWallet || isLocked) {
    return (
      <Screen scroll contentContainerStyle={styles.content}>
        <ScreenHeader title="Send" onBack={() => router.back()} />
        <EmptyState
          icon={icons.wallet}
          title={isLocked ? 'Wallet Locked' : 'No Active Wallet'}
          message={
            isLocked
              ? 'Please unlock your wallet to sign and broadcast transactions.'
              : 'Create or import a wallet to send assets.'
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

  return (
    <Screen scroll keyboardAvoiding contentContainerStyle={styles.content}>
      {/* Top App Bar Header */}
      <ScreenHeader
        title="Send"
        onBack={() => router.back()}
        right={
          <View style={styles.networkBadge}>
            <View style={styles.greenDot} />
            <BodyText weight="500" style={styles.networkLabel}>
              {activeChain === 'sepolia' ? 'Sepolia' : 'Mainnet'}
            </BodyText>
          </View>
        }
      />

      {/* 1. Selected Asset Card */}
      <Card variant="low" style={styles.assetCard}>
        <View style={styles.assetLeft}>
          <View style={styles.tokenCircle}>
            <HeadlineText
              weight="700"
              style={[styles.tokenGlyph, { color: tokenColor }]}>
              {tokenGlyph}
            </HeadlineText>
            <View style={styles.tokenDotWrap}>
              <View style={styles.greenDotSm} />
            </View>
          </View>
          <View style={styles.assetMeta}>
            <View style={styles.assetTitleRow}>
              <HeadlineText weight="700" style={styles.assetSymbol}>
                {displaySymbol}
              </HeadlineText>
              <BodyText style={styles.assetName}>{tokenName}</BodyText>
            </View>
            <MonoText style={styles.assetAvail}>
              Avail:{' '}
              <MonoText weight="500" style={styles.assetAvailHighlight}>
                {displayBalanceAmount}
              </MonoText>{' '}
              <MonoText style={styles.assetAvailUsd}>
                ({displayBalanceUsd})
              </MonoText>
            </MonoText>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change asset"
          onPress={() =>
            router.push({
              pathname: '/token/select',
              params: { target: 'send' },
            })
          }
          style={({ pressed }) => [
            styles.changeBtn,
            pressed && styles.changeBtnPressed,
          ]}>
          <BodyText weight="600" style={styles.changeBtnText}>
            Change
          </BodyText>
          <Icon name={icons.expandMore} size={16} color={colors.outline} />
        </Pressable>
      </Card>

      {/* 2. Recipient Address Section */}
      <View style={styles.recipientSection}>
        <View style={styles.recipientLabelRow}>
          <BodyText weight="500" style={styles.recipientLabel}>
            Recipient Address
          </BodyText>
          <BodyText style={styles.recipientHint}>ENS or Hex Address</BodyText>
        </View>

        <View
          style={[
            styles.inputWrap,
            errorMsg && !recipient.trim() ? styles.inputWrapError : null,
          ]}>
          <TextInput
            value={recipient}
            onChangeText={(text) => {
              setRecipient(text);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="0x... or ENS domain"
            placeholderTextColor="rgba(132, 142, 156, 0.5)"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.addressInput}
          />
          <View style={styles.inputAccessories}>
            <Pressable
              onPress={handlePaste}
              accessibilityRole="button"
              accessibilityLabel="Paste address"
              style={({ pressed }) => [
                styles.pasteBtn,
                pressed && styles.pasteBtnPressed,
              ]}>
              <BodyText weight="600" style={styles.pasteText}>
                Paste
              </BodyText>
            </Pressable>
            <IconButton
              accessibilityLabel="Scan recipient QR"
              size={32}
              shape="square"
              variant="ghost"
              icon={
                <Icon
                  name={icons.qrScanner}
                  size={18}
                  color={colors.outline}
                />
              }
              onPress={() =>
                router.push({
                  pathname: '/send/recipient',
                  params: { tokenId: token.id },
                })
              }
            />
          </View>
        </View>

      </View>

      {/* 3. Amount Input Section */}
      <Card variant="low" style={styles.amountCard}>
        {/* Unit Switcher */}
        <Pressable
          onPress={toggleUnit}
          accessibilityRole="button"
          accessibilityLabel="Toggle currency unit"
          style={styles.unitPill}>
          <Icon name={icons.swapVert} size={14} color={colors.outline} />
          <BodyText style={styles.unitText}>
            {isUsdMode ? 'USD' : displaySymbol}
          </BodyText>
        </Pressable>

        <View style={styles.amountCenter}>
          <View style={styles.amountInputRow}>
            <TextInput
              value={amount}
              onChangeText={handleAmountChange}
              placeholder="0"
              placeholderTextColor={colors.outline}
              accessibilityLabel={`Amount in ${isUsdMode ? 'USD' : token.symbol}`}
              keyboardType="decimal-pad"
              style={styles.amountBigInput}
            />
            <HeadlineText weight="700" style={styles.amountSymbol}>
              {isUsdMode ? 'USD' : token.symbol}
            </HeadlineText>
          </View>
          <MonoText style={styles.fiatEstimate}>{fiatEquivalent}</MonoText>
        </View>

        {/* Amount shortcuts */}
        <View style={styles.percentGrid}>
          <Pressable accessibilityRole="button"
            hitSlop={8}
            onPress={handleMax}
            style={({ pressed }) => [
              styles.maxBtn,
              pressed && styles.maxPressed,
            ]}>
            <MonoText weight="600" style={styles.maxText}>
              MAX
            </MonoText>
          </Pressable>
        </View>

        <View style={styles.availRow}>
          <BodyText style={styles.availLabel}>Available to send:</BodyText>
          <MonoText weight="500" style={styles.availValue}>
            {token.balanceAmount}
          </MonoText>
        </View>
      </Card>

      {errorMsg || sendError ? (
        <BodyText style={styles.errorBanner}>{errorMsg || sendError}</BodyText>
      ) : null}

      {/* 5. Primary Continue Action Button */}
      <View style={styles.actionWrap}>
        <PrimaryButton
          label={
            isSending
              ? 'Signing & Sending...'
              : sentSuccess
              ? 'Transaction Sent!'
              : 'Next'
          }
          loading={isSending}
          disabled={isSending}
          icon={
            !sentSuccess && !isSending ? (
              <Icon name={icons.arrowForward} size={20} color="#FFFFFF" />
            ) : sentSuccess ? (
              <Icon name={icons.check} size={20} color="#FFFFFF" />
            ) : undefined
          }
          style={sentSuccess ? styles.successBtn : styles.continueBtn}
          onPress={handleContinue}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  networkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  greenDotSm: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.success,
  },
  networkLabel: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  assetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  assetLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  tokenCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceHighest,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tokenGlyph: {
    fontSize: 18,
    lineHeight: 24,
  },
  tokenDotWrap: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assetMeta: {
    flex: 1,
    gap: 2,
  },
  assetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  assetSymbol: {
    ...typography.sectionTitle,
    color: colors.textPrimary,
  },
  assetName: {
    ...typography.caption,
    color: colors.outline,
  },
  assetAvail: {
    ...typography.dataMonoSm,
    color: colors.outline,
  },
  assetAvailHighlight: {
    color: colors.textPrimary,
  },
  assetAvailUsd: {
    color: colors.outline,
    opacity: 0.8,
  },
  changeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  changeBtnPressed: {
    backgroundColor: colors.surfaceElevated,
  },
  changeBtnText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  recipientSection: {
    gap: spacing.sm,
  },
  recipientLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  recipientLabel: {
    ...typography.caption,
    color: colors.outline,
    letterSpacing: 0.4,
  },
  recipientHint: {
    ...typography.caption,
    color: colors.outline,
    opacity: 0.8,
  },
  inputWrap: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceLow,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    minHeight: 52,
    paddingHorizontal: 12,
  },
  inputWrapError: {
    borderColor: colors.error,
  },
  addressInput: {
    flex: 1,
    fontFamily: typography.dataMono.fontFamily,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: 12,
    paddingRight: 80,
  },
  inputAccessories: {
    position: 'absolute',
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pasteBtn: {
    backgroundColor: colors.surfaceHigh,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  pasteBtnPressed: {
    backgroundColor: colors.surfaceElevated,
  },
  pasteText: {
    ...typography.caption,
    color: colors.primaryTint,
  },
  amountCard: {
    padding: spacing.lg,
    alignItems: 'center',
    position: 'relative',
  },
  unitPill: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  unitText: {
    ...typography.caption,
    color: colors.outline,
  },
  amountCenter: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
  },
  amountBigInput: {
    ...typography.displayBalanceMobile,
    color: colors.textPrimary,
    textAlign: 'center',
    minWidth: 80,
    paddingVertical: 0,
  },
  amountSymbol: {
    ...typography.sectionTitle,
    color: colors.brand,
  },
  fiatEstimate: {
    ...typography.dataMono,
    color: colors.outline,
    marginTop: 2,
  },
  percentGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  maxBtn: {
    minWidth: 56,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  maxPressed: {
    backgroundColor: colors.brandHover,
  },
  maxText: {
    ...typography.dataMonoSm,
    color: colors.brand,
  },
  availRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(68, 70, 85, 0.2)',
  },
  availLabel: {
    ...typography.caption,
    color: colors.outline,
  },
  availValue: {
    ...typography.dataMonoSm,
    color: colors.textPrimary,
  },
  errorBanner: {
    ...typography.caption,
    color: colors.error,
    textAlign: 'center',
  },
  actionWrap: {
    marginTop: spacing.xs,
  },
  continueBtn: {
    width: '100%',
    height: 48,
  },
  successBtn: {
    width: '100%',
    height: 48,
    backgroundColor: colors.success,
  },
});
