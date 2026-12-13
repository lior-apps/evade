import { Alert, Clipboard, Linking, Modal, Platform, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BUILD_INFO, formatVersionLine } from '../config/buildInfo';
import { useSettingsStore } from '../state/settingsStore';
import { GlassButton } from './GlassButton';
import { createPrompt, usePromptStyles } from './prompt';

const useFeedbackSheet = createPrompt();

function buildFeedbackMailto(): string {
  const versionLine = formatVersionLine();
  const osInfo = `${Platform.OS} ${String(Platform.Version)}`;
  const body = `\n\n---\n${versionLine}\nDevice: ${osInfo}\n`;
  return `mailto:${BUILD_INFO.supportEmail}?subject=${encodeURIComponent('Evade Feedback')}&body=${encodeURIComponent(body)}`;
}

export function openFeedbackSheet(): void {
  useFeedbackSheet.getState().open();
}

export function ShakeFeedbackModal() {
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
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={2}
            style={styles.title}
          >
            Send feedback?
          </Text>
          <Text style={styles.body}>
            Open your mail app to send feedback to {BUILD_INFO.supportEmail}.
          </Text>
          <GlassButton
            testID="feedback.send"
            title="Send"
            onPress={() => {
              void Linking.openURL(buildFeedbackMailto())
                .then(close)
                .catch(() =>
                  Alert.alert('Could not open Mail.', `Email ${BUILD_INFO.supportEmail}.`, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Copy email',
                      onPress: () => Clipboard.setString(BUILD_INFO.supportEmail),
                    },
                  ]),
                );
            }}
          />
          <GlassButton
            testID="feedback.disable"
            title="Don't ask on shake"
            variant="secondary"
            onPress={() => {
              setShakeFeedbackEnabled(false);
              close();
            }}
          />
          <GlassButton testID="feedback.close" title="Close" variant="secondary" onPress={close} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
