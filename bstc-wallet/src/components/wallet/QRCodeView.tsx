import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { HeadlineText } from '@/components/ui/Icon';
import { colors, radii } from '@/theme';

type QRCodeViewProps = {
  value: string;
  size?: number;
  badgeText?: string;
};

const PADDING = 12;

/**
 * Scannable QR code in a white container with the centered BSTC badge.
 * Uses error-correction level H so the badge does not break scanning.
 */
export function QRCodeView({ value, size = 192, badgeText = 'BSTC' }: QRCodeViewProps) {
  return (
    <View
      style={[styles.container, { width: size, height: size }]}
      accessibilityRole="image"
      accessibilityLabel={`QR code for ${value}`}>
      <QRCode
        value={value}
        size={size - PADDING * 2}
        ecl="H"
        color="#0B0E11"
        backgroundColor="#FFFFFF"
      />

      {/* Center BSTC Security Shield Badge */}
      <View style={styles.badgeWrap}>
        <View style={styles.badgeBox}>
          <HeadlineText weight="700" style={styles.badgeText}>
            {badgeText}
          </HeadlineText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.xl,
    padding: PADDING,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  badgeWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  badgeBox: {
    width: 40,
    height: 40,
    borderRadius: radii.lg,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.brand,
    letterSpacing: -0.5,
  },
});
