import type React from 'react';
import { Pressable, View } from 'react-native';
import { useColors } from '../const/colors';

interface NeonToggleProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}
export const NeonToggle: React.FC<NeonToggleProps> = ({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
}) => {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      aria-checked={value}
      aria-disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={{ minHeight: 48, minWidth: 56, justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}
    >
      <View
        style={{
          width: 48,
          height: 24,
          borderWidth: 2,
          borderColor: colors.textMuted,
          backgroundColor: value ? colors.textPrimary : 'transparent',
          padding: 2,
        }}
      >
        <View
          style={{
            width: 16,
            height: 16,
            backgroundColor: value ? colors.backgroundDeep : colors.textMuted,
            transform: [{ translateX: value ? 24 : 0 }],
          }}
        />
      </View>
    </Pressable>
  );
};
