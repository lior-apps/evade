import { useTranslation } from 'react-i18next';
import { Alert, Clipboard, Image, Linking, Pressable, Text, View } from 'react-native';
import { BUILD_INFO, formatVersionLine } from '../config/buildInfo';
import { themed } from '../const/colors';
import { Group, Row } from './SettingsRow';

export function AboutSection() {
  const { t } = useTranslation();
  return (
    <Group title={t('settings.about')} testID="settings.about">
      <VersionRow />
      <LegalRows />
    </Group>
  );
}

function VersionRow() {
  const { t } = useTranslation();
  const styles = useStyles();
  const versionLine = formatVersionLine();
  const details = `${versionLine}. ${BUILD_INFO.copyright}. ${BUILD_INFO.supportEmail}`;
  return (
    <Pressable
      style={styles.identityRow}
      testID="settings.about.version"
      accessibilityRole="button"
      accessibilityLabel={details}
      accessibilityHint={t('about.copyVersion')}
      onPress={() => {
        Clipboard.setString(versionLine);
        Alert.alert(t('about.versionCopied'));
      }}
    >
      <Image
        accessible={false}
        importantForAccessibility="no"
        source={require('../../assets/icon.png')}
        style={styles.icon}
      />
      <View
        style={styles.identityText}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Text maxFontSizeMultiplier={1.8} style={styles.appName}>
          {BUILD_INFO.appName}
        </Text>
        <Text maxFontSizeMultiplier={1.6} style={styles.versionText}>
          {versionLine}
        </Text>
        <Text maxFontSizeMultiplier={1.6} style={styles.metaText}>
          {BUILD_INFO.copyright}
        </Text>
        <Text maxFontSizeMultiplier={1.4} style={styles.metaText}>
          {BUILD_INFO.supportEmail}
        </Text>
      </View>
    </Pressable>
  );
}

function LegalRows() {
  const { t } = useTranslation();
  return (
    <>
      <Row
        icon="document"
        testID="settings.about.terms"
        title={t('common.termsOfUse')}
        link="external"
        onPress={() => void Linking.openURL(BUILD_INFO.termsUrl)}
      />
      <Row
        icon="privacy"
        testID="settings.about.privacy"
        title={t('common.privacyPolicy')}
        link="external"
        onPress={() => void Linking.openURL(BUILD_INFO.privacyUrl)}
      />
      <Row
        icon="code"
        testID="settings.about.licenses"
        title={t('about.licenses')}
        onPress={() => Alert.alert(t('about.licenses'), t('about.licensesBody'))}
      />
    </>
  );
}

const useStyles = themed((colors) => ({
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
    padding: 12,
  },
  icon: { width: 30, height: 30, borderWidth: 1, borderColor: colors.gridLines },
  identityText: { flex: 1, gap: 4 },
  appName: { fontSize: 22, color: colors.accent, fontFamily: 'HazardDisplay' },
  versionText: { fontSize: 13, color: colors.textPrimary },
  metaText: { fontSize: 12, color: colors.textMuted },
}));
