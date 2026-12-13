import type React from 'react';
import { type AccessibilityRole, Text, type TextStyle } from 'react-native';
import { useColors } from '../const/colors';

interface ChromeTextProps {
  testID?: string;
  children: string;
  size?: number;
  style?: TextStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
}

export const ChromeText: React.FC<ChromeTextProps> = ({
  children,
  size = 48,
  style,
  testID,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole,
}) => {
  const colors = useColors();
  return (
    <Text
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityRole={accessibilityRole}
      maxFontSizeMultiplier={size >= 80 ? 1.5 : 2}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.25}
      style={{
        flexShrink: 1,
        maxWidth: '100%',
        fontFamily: 'HazardDisplay',
        fontSize: size,
        lineHeight: size * 1.05,
        color: colors.textPrimary,
        fontVariant: ['tabular-nums'],
        letterSpacing: -size * 0.02,
        ...style,
      }}
    >
      {children}
    </Text>
  );
};
