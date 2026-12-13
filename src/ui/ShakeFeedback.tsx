import { useTranslation } from 'react-i18next';
import { Alert, Clipboard, Linking, Modal, Platform, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BUILD_INFO, formatVersionLine } from '../config/buildInfo';
import { useSettingsStore } from '../state/settingsStore';
import { GlassButton } from './GlassButton';
import { createPrompt, usePromptStyles } from './prompt';

const useFeedbackSheet = createPrompt();

function buildFeedbackMailto(subject: string): string {
  const versionLine = formatVersionLine();
  const osInfo = `${Platform.OS} ${String(Platform.Version)}`;
  const body = `\n\n---\n${versionLine}\nDevice: ${osInfo}\n`;
  return `mailto:${BUILD_INFO.supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function openFeedbackSheet(): void {
  useFeedbackSheet.getState().open();
}

export function ShakeFeedbackModal() {
  const { t } = useTranslation();
  const styles = usePromptStyles();
  const { visible, close } = useFeedbackSheet();
  const setShakeFeedbackEnabled = useSettingsStore((s) => s.setShakeFeedbackEnabled);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <SafeAreaView style={styles.overlay}>
        <ScrollView
          style={styles.sheet}
          contentContainerStyle={{ gap: 16 }}
          testID="feedback.sheet"
          accessibilityViewIsModal
        >
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={2}
            style={styles.title}
          >
            {t('feedback.title')}
          </Text>
          <Text style={styles.body}>{t('feedback.body', { email: BUILD_INFO.supportEmail })}</Text>
          <GlassButton
            testID="feedback.send"
            title={t('common.send')}
            onPress={() => {
              void Linking.openURL(buildFeedbackMailto(t('feedback.subject')))
                .then(close)
                .catch(() =>
                  Alert.alert(
                    t('feedback.couldNotOpenMail'),
                    t('feedback.emailInstead', { email: BUILD_INFO.supportEmail }),
                    [
                      { text: t('common.cancel'), style: 'cancel' },
                      {
                        text: t('common.copyEmail'),
                        onPress: () => Clipboard.setString(BUILD_INFO.supportEmail),
                      },
                    ],
                  ),
                );
            }}
          />
          <GlassButton
            testID="feedback.disable"
            title={t('feedback.dontAskOnShake')}
            variant="secondary"
            onPress={() => {
              setShakeFeedbackEnabled(false);
              close();
            }}
          />
          <GlassButton
            testID="feedback.close"
            title={t('common.close')}
            variant="secondary"
            onPress={close}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
