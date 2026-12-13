import { useTranslation } from 'react-i18next';
import { Modal, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { adManager } from '../ads/adManager';
import { useSettingsStore } from '../state/settingsStore';
import { GlassButton } from './GlassButton';
import { createPrompt, usePromptStyles } from './prompt';

export const useTrackingExplanation = createPrompt();

export function TrackingExplanationModal() {
  const { t } = useTranslation();
  const styles = usePromptStyles();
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
        <View
          style={[styles.sheet, { flexGrow: 0, gap: 16 }]}
          testID="tracking.explanation"
          accessibilityViewIsModal
        >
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
