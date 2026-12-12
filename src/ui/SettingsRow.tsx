import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { themed, useColors } from '../const/colors';
import { ShareIcon } from './ShareIcon';

const icons = {
  plan: 'M3 5h18v14H3z M3 10h18 M7 15h4',
  music: 'M9 17V6l11-3v12 M9 17a3 3 0 1 1-3-3h3 M20 15a3 3 0 1 1-3-3h3',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 9q3 3 0 6 M19 6q6 6 0 12',
  phone: 'M7 3h10v18H7z M3 8v8 M21 8v8 M11 18h2',
  sliders: 'M3 7h5m4 0h9M3 17h10m4 0h4 M8 5h4v4H8z M13 15h4v4h-4z',
  hand: 'M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-12 5l-5-7q0-3 3-1l2 2z',
  reset: 'M3 4v6h6 M3 10a9 9 0 1 1 2 8',
  play: 'M6 3l14 9-14 9z',
  privacy: 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M8 11l3 3 5-5',
  account: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',
  delete: 'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',
  mail: 'M2 5h20v14H2z M2 5l10 8L22 5',
  star: 'M12 2l3 7h7l-5.5 5 2 7-6.5-4-6.5 4 2-7L2 9h7z',
  document: 'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h5',
  code: 'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16',
};

export function Group({
  title,
  children,
  testID,
}: {
  title: string;
  children: ReactNode;
  testID?: string;
}) {
  const styles = useStyles();

  return (
    <View testID={testID}>
      <Text accessibilityRole="header" style={styles.heading}>
        {title}
      </Text>
      <View style={styles.group}>{children}</View>
    </View>
  );
}
type Props = {
  icon: keyof typeof icons | 'help' | 'share';
  title: string;
  value?: string;
  testID?: string;
  disabled?: boolean;
  danger?: boolean;
  children?: ReactNode;
  onPress?: () => void;
  toggle?: boolean;
  onToggle?: (value: boolean) => void;
};
export function Row({
  icon,
  title,
  value,
  testID,
  disabled,
  danger,
  children,
  onPress,
  toggle,
  onToggle,
}: Props) {
  const styles = useStyles();
  const colors = useColors();

  const tint = danger ? colors.danger : colors.accent;
  const label = value ? `${title}, ${value}` : title;
  const content = (
    <>
      <View style={[styles.icon, { backgroundColor: `${tint}20` }]}>
        {icon === 'share' && <ShareIcon />}
        {icon === 'help' && <Ionicons name="help-circle-outline" size={21} color={tint} />}
        {icon !== 'share' && icon !== 'help' && (
          <Svg width={19} height={19} viewBox="0 0 24 24">
            <Path
              d={icons[icon]}
              stroke={tint}
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        )}
      </View>
      <View style={styles.labels}>
        <Text maxFontSizeMultiplier={2} style={[styles.label, danger && { color: tint }]}>
          {title}
        </Text>
        {value && (
          <Text maxFontSizeMultiplier={2} style={styles.value}>
            {value}
          </Text>
        )}
      </View>
      {onToggle && (
        <Switch
          accessibilityLabel={title}
          value={toggle}
          onValueChange={onToggle}
          trackColor={{ true: colors.switchTrack }}
        />
      )}
      {onPress && (
        <Text allowFontScaling={false} style={styles.arrow}>
          ›
        </Text>
      )}
    </>
  );
  return (
    <View style={styles.row}>
      {onPress ? (
        <Pressable
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={icon === 'help' ? 'Help' : label}
          disabled={disabled}
          onPress={onPress}
          style={({ pressed }) => [styles.inner, (pressed || disabled) && { opacity: 0.95 }]}
        >
          {content}
        </Pressable>
      ) : (
        <View style={styles.inner}>{content}</View>
      )}
      {children}
    </View>
  );
}
const useStyles = themed((colors) => ({
  heading: {
    color: colors.textMuted,
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 12,
    marginBottom: 16,
  },
  group: {
    backgroundColor: colors.backgroundPanel,
    borderRadius: Platform.OS === 'ios' ? 14 : 20,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.gridLines,
  },
  inner: {
    flex: 1,
    minHeight: Platform.OS === 'ios' ? 52 : 60,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  labels: { flex: 1 },
  label: { color: colors.textPrimary, fontSize: 16 },
  value: { color: colors.textMuted, fontSize: 14 },
  arrow: { color: colors.textMuted, fontSize: 24 },
}));
