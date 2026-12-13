import type React from 'react';
import { useState } from 'react';
import { Platform, Pressable, Text, type ViewStyle } from 'react-native';
import { themed } from '../const/colors';

interface GlassButtonProps {
  testID?: string;
  title: string;
  icon?: React.ReactNode;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'normal' | 'large';
  style?: ViewStyle;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export const GlassButton: React.FC<GlassButtonProps> = ({
  testID,
  title,
  icon,
  onPress,
  variant = 'primary',
  size = 'normal',
  style,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
}) => {
  const styles = useStyles();

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      focusable={!disabled}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        icon ? styles.withIcon : undefined,
        (hovered || focused) && styles.highlight,
        size === 'large' && styles.large,
        variant === 'primary' && styles.primary,
        variant === 'danger' && styles.danger,
        (pressed || disabled) && styles.dimmed,
        style,
      ]}
    >
      {icon}
      <Text
        maxFontSizeMultiplier={2}
        style={[
          styles.text,
          size === 'large' && styles.largeText,
          variant === 'primary' && styles.primaryText,
          variant === 'danger' && styles.dangerText,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
};

const useStyles = themed((colors) => ({
  highlight: { outlineWidth: 2, outlineColor: colors.textPrimary, outlineStyle: 'solid' },
  withIcon: { flexDirection: 'row', gap: 12 },
  button: {
    minHeight: Platform.OS === 'android' ? 48 : 44,
    minWidth: Platform.OS === 'android' ? 48 : 44,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  large: { minHeight: 72 },
  primary: { backgroundColor: colors.action },
  danger: { borderWidth: 2, borderColor: colors.danger },
  text: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  largeText: {
    fontFamily: 'HazardDisplay',
    fontSize: 32,
    letterSpacing: 0.5,
  },
  primaryText: { color: colors.onAction },
  dangerText: { color: colors.danger },
  dimmed: { opacity: 0.9 },
}));
