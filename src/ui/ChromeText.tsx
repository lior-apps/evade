import type React from 'react';
import { Text, type TextStyle } from 'react-native';
import { useColors } from '../const/colors';

interface ChromeTextProps {
  testID?: string;
  children: string;
  size?: number;
  style?: TextStyle;
}

export const ChromeText: React.FC<ChromeTextProps> = ({ children, size = 48, style, testID }) => {
  const colors = useColors();
  return (
    <Text
      testID={testID}
      maxFontSizeMultiplier={size >= 44 ? 1.25 : 1.8}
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
