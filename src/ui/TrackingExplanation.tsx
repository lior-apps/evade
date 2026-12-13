import { useTranslation } from 'react-i18next';
import { Modal, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { adManager } from '../ads/adManager';
import { themed } from '../const/colors';
import { useSettingsStore } from '../state/settingsStore';
import { GlassButton } from './GlassButton';

export const useTrackingExplanation = create<{
  visible: boolean;
  open: () => void;
  close: () => void;
}>((set) => ({
  visible: false,
  open: () => set({ visible: true }),
  close: () => set({ visible: false }),
}));

export function TrackingExplanationModal() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { visible, close } = useTrackingExplanation();
  const setTrackingExplained = useSettingsStore((s) => s.setTrackingExplained);

  const handleContinue = () => {
    setTrackingExplained(true);
    close();
    void adManager.initialize();
  };

  const handleNotNow = () => {
    useSettingsStore.setState({ trackingExplained: false, trackingDeferred: true });
    close();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleNotNow}>
      <SafeAreaView style={styles.overlay}>
        <View style={styles.sheet} testID="tracking.explanation" accessibilityViewIsModal>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={2}
            style={styles.title}
          >
            {t('common.adPreferences')}
          </Text>
          <ScrollView style={{ flexShrink: 1 }}>
            <Text style={styles.body}>{t('tracking.body')}</Text>
          </ScrollView>
          <GlassButton
            testID="tracking.continue"
            title={t('common.continue')}
            onPress={handleContinue}
          />
          {Platform.OS === 'android' && (
            <GlassButton
              testID="tracking.notNow"
              title={t('common.notNow')}
              variant="secondary"
              onPress={handleNotNow}
            />
          )}
        </View>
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
    gap: 16,
    padding: 24,
    backgroundColor: colors.backgroundDeep,
    borderWidth: 1,
    borderColor: colors.gridLines,
  },
  title: { color: colors.accent, fontSize: 28, fontFamily: 'HazardDisplay' },
  body: { color: colors.textPrimary, fontSize: 16, lineHeight: 22 },
}));
