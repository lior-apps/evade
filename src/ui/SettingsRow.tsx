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

const switchSlop = { top: 8, bottom: 8, left: 8, right: 8 };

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
      <Text accessibilityRole="header" maxFontSizeMultiplier={2} style={styles.heading}>
        {title}
      </Text>
      <View style={styles.group}>{children}</View>
    </View>
  );
}

type LinkKind = 'external' | 'internal';
type IconName = keyof typeof icons | 'help' | 'share';
type Props = {
  icon: IconName;
  title: string;
  value?: string;
  testID?: string;
  disabled?: boolean;
  danger?: boolean;
  children?: ReactNode;
  onPress?: () => void;
  toggle?: boolean;
  onToggle?: (value: boolean) => void;
  link?: LinkKind;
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
  link,
}: Props) {
  const styles = useStyles();
  const label = value ? `${title}, ${value}` : title;
  return (
    <View style={styles.row}>
      <RowMain
        testID={testID}
        disabled={disabled}
        label={label}
        link={link}
        onPress={onPress}
        labeled={!onToggle}
      >
        <RowIcon icon={icon} danger={danger} />
        <RowTitle title={title} value={value} danger={danger} link={link} />
        <RowTrailing
          link={link}
          danger={danger}
          label={label}
          toggle={toggle}
          onPress={onPress}
          onToggle={onToggle}
        />
      </RowMain>
      {children}
    </View>
  );
}

function RowMain({
  testID,
  disabled,
  label,
  link,
  onPress,
  labeled,
  children,
}: {
  testID?: string;
  disabled?: boolean;
  label: string;
  link?: LinkKind;
  onPress?: () => void;
  labeled: boolean;
  children: ReactNode;
}) {
  const styles = useStyles();
  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole={link === 'external' ? 'link' : 'button'}
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [styles.inner, (pressed || disabled) && styles.dimmed]}
      >
        {children}
      </Pressable>
    );
  }
  if (!labeled) {
    return (
      <View testID={testID} style={styles.inner}>
        {children}
      </View>
    );
  }
  return (
    <View testID={testID} accessible accessibilityLabel={label} style={styles.inner}>
      {children}
    </View>
  );
}

function RowIcon({ icon, danger }: { icon: IconName; danger?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  const tint = danger ? colors.danger : colors.accent;
  return (
    <View
      style={[styles.icon, { backgroundColor: `${tint}20` }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <RowGlyph icon={icon} tint={tint} />
    </View>
  );
}

function RowGlyph({ icon, tint }: { icon: IconName; tint: string }) {
  if (icon === 'share') return <ShareIcon />;
  if (icon === 'help') {
    return <Ionicons name="help-circle-outline" size={21} color={tint} allowFontScaling={false} />;
  }
  return (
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
  );
}

function RowTitle({
  title,
  value,
  danger,
  link,
}: {
  title: string;
  value?: string;
  danger?: boolean;
  link?: LinkKind;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View
      style={styles.labels}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text
        maxFontSizeMultiplier={2}
        style={[styles.label, { color: titleColor(colors, danger, link) }]}
      >
        {title}
      </Text>
      {value ? (
        <Text maxFontSizeMultiplier={2} style={styles.value}>
          {value}
        </Text>
      ) : null}
    </View>
  );
}

function titleColor(colors: ReturnType<typeof useColors>, danger?: boolean, link?: LinkKind) {
  if (danger) return colors.danger;
  if (link) return colors.accent;
  return colors.textPrimary;
}

function RowTrailing({
  link,
  danger,
  label,
  toggle,
  onPress,
  onToggle,
}: {
  link?: LinkKind;
  danger?: boolean;
  label: string;
  toggle?: boolean;
  onPress?: () => void;
  onToggle?: (value: boolean) => void;
}) {
  const colors = useColors();
  if (onToggle) {
    return (
      <Switch
        accessibilityLabel={label}
        value={!!toggle}
        onValueChange={onToggle}
        hitSlop={switchSlop}
        trackColor={{ true: colors.switchTrack }}
      />
    );
  }
  if (!onPress && !link) return null;
  const name = link === 'external' ? 'arrow-up-right-box-outline' : 'chevron-forward';
  return (
    <Ionicons
      name={name}
      size={20}
      color={trailingColor(colors, danger, link)}
      allowFontScaling={false}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

function trailingColor(colors: ReturnType<typeof useColors>, danger?: boolean, link?: LinkKind) {
  if (danger) return colors.danger;
  if (link) return colors.accent;
  return colors.textMuted;
}

const useStyles = themed((colors) => ({
  heading: {
    color: colors.textMuted,
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 12,
    marginBottom: 8,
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
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    minHeight: Platform.OS === 'ios' ? 52 : 60,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dimmed: { opacity: 0.95 },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  labels: { flex: 1, minWidth: 0 },
  label: { color: colors.textPrimary, fontSize: 16 },
  value: { color: colors.textMuted, fontSize: 14 },
}));
