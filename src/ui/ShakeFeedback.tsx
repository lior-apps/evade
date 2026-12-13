import { useTranslation } from 'react-i18next';
import { Alert, Clipboard, Linking, Modal, Platform, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { BUILD_INFO, formatVersionLine } from '../config/buildInfo';
import { themed } from '../const/colors';
import { useSettingsStore } from '../state/settingsStore';
import { GlassButton } from './GlassButton';

const useFeedbackSheet = create<{
  visible: boolean;
  open: () => void;
  close: () => void;
}>((set) => ({
  visible: false,
  open: () => set({ visible: true }),
  close: () => set({ visible: false }),
}));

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
  const styles = useStyles();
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

const useStyles = themed((colors) => ({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.scrim,
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '100%',
    flexGrow: 0,
    padding: 24,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.gridLines,
  },
  title: { color: colors.accent, fontSize: 28, fontFamily: 'HazardDisplay' },
  body: { color: colors.textPrimary, fontSize: 16, lineHeight: 22 },
}));
