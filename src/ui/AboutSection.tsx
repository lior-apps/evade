import { Alert, Clipboard, Image, Linking, Pressable, Text, View } from 'react-native';
import { BUILD_INFO, formatVersionLine } from '../config/buildInfo';
import { themed } from '../const/colors';
import { Group, Row } from './SettingsRow';

const LICENSES_TEXT =
  'Barlow Condensed Bold — SIL Open Font License 1.1.\n\nSoundtracks (Level 1, 2, 3) — Juhani Junkala, CC0 Public Domain.\n\nBuilt with React Native, Expo, Zustand, and i18next (MIT).';

export function AboutSection() {
  const styles = useStyles();

  const versionLine = formatVersionLine();
  return (
    <Group title="About" testID="settings.about">
      <Pressable
        style={styles.identityRow}
        testID="settings.about.version"
        accessibilityRole="button"
        accessibilityLabel={versionLine}
        accessibilityHint="Copy version"
        onPress={() => {
          Clipboard.setString(versionLine);
          Alert.alert('Version copied.');
        }}
      >
        <Image source={require('../../assets/icon.png')} style={styles.icon} />
        <View style={styles.identityText}>
          <Text style={styles.appName}>{BUILD_INFO.appName}</Text>
          <Text style={styles.versionText}>{versionLine}</Text>
          <Text style={styles.metaText}>{BUILD_INFO.copyright}</Text>
          <Text style={styles.metaText}>{BUILD_INFO.supportEmail}</Text>
        </View>
      </Pressable>
      <Row
        icon="document"
        testID="settings.about.terms"
        title="Terms"
        onPress={() => void Linking.openURL(BUILD_INFO.termsUrl)}
      />
      <Row
        icon="privacy"
        testID="settings.about.privacy"
        title="Privacy Policy"
        onPress={() => void Linking.openURL(BUILD_INFO.privacyUrl)}
      />
      <Row
        icon="code"
        testID="settings.about.licenses"
        title="Open-source licenses"
        onPress={() => Alert.alert('Open-source licenses', LICENSES_TEXT)}
      />
    </Group>
  );
}
const useStyles = themed((colors) => ({
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, padding: 12 },
  icon: { width: 30, height: 30, borderWidth: 1, borderColor: colors.gridLines },
  identityText: { flex: 1, gap: 4 },
  appName: { fontSize: 22, color: colors.accent, fontFamily: 'HazardDisplay' },
  versionText: { fontSize: 13, color: colors.textPrimary },
  metaText: { fontSize: 12, color: colors.textMuted },
}));
