import { Pressable, StyleSheet, View } from 'react-native';

import { BodyText, Icon } from '@/components/ui/Icon';
import { colors, radii, spacing, typography } from '@/theme';

type QuickActionProps = {
  label: string;
  icon: string;
  onPress?: () => void;
  iconSize?: number;
  disabled?: boolean;
};

/**
 * Circular quick action used on Wallet Home (Send / Receive / Buy / Swap).
 */
export function QuickAction({
  label,
  icon,
  onPress,
  iconSize = 24,
  disabled = false,
}: QuickActionProps) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={disabled ? `${label} (Coming soon)` : label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.wrap,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <View style={[styles.circle, disabled && styles.disabledCircle]}>
        <Icon
          name={icon}
          size={iconSize}
          color={disabled ? colors.outline : colors.textPrimary}
        />
      </View>
      <BodyText
        weight="500"
        style={[styles.label, disabled && { color: colors.outline }]}>
        {label}
      </BodyText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.5,
  },
  disabledCircle: {
    borderColor: 'transparent',
    backgroundColor: colors.surfaceLow,
  },
  label: {
    ...typography.bodySecondary,
    color: colors.textPrimary,
  },
});
