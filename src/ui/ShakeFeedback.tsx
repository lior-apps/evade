import {
  Alert,
  Clipboard,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { BUILD_INFO, formatVersionLine } from '../config/buildInfo';
import { COLORS } from '../const/colors';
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

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '100%',
    flexGrow: 0,
    padding: 24,
    backgroundColor: COLORS.backgroundDeep,
    borderWidth: 1,
    borderColor: COLORS.gridLines,
  },
  title: { color: COLORS.chromeGold, fontSize: 28, fontFamily: 'HazardDisplay' },
  body: { color: COLORS.textPrimary, fontSize: 16, lineHeight: 22 },
});
