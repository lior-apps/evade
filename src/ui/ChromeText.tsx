import type React from 'react';
import { Text, type TextStyle } from 'react-native';
import { COLORS } from '../const/colors';

interface ChromeTextProps {
  children: string;
  size?: number;
  style?: TextStyle;
}

export const ChromeText: React.FC<ChromeTextProps> = ({ children, size = 48, style }) => (
  <Text
    style={{
      fontFamily: 'HazardDisplay',
      fontSize: size,
      lineHeight: size * 1.05,
      color: COLORS.textPrimary,
      fontVariant: ['tabular-nums'],
      letterSpacing: -size * 0.02,
      ...style,
    }}
  >
    {children}
  </Text>
);
