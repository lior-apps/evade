import type React from 'react';
import { View, type ViewStyle } from 'react-native';
import { useColors } from '../const/colors';

interface HexFrameProps {
  children: React.ReactNode;
  width: number;
  height: number;
  color?: 'cyan' | 'magenta' | 'purple';
  glowPulse?: boolean;
  style?: ViewStyle;
}

export const HexFrame: React.FC<HexFrameProps> = ({ children, width, height, style }) => {
  const colors = useColors();
  return (
    <View
      style={[
        {
          width: '100%',
          maxWidth: width,
          height,
          backgroundColor: colors.backgroundDeep,
          borderTopWidth: 2,
          borderColor: colors.textPrimary,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};
