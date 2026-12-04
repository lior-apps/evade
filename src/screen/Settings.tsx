import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { trackSettingChanged } from '../analytics';
import { SOUNDTRACKS } from '../audio/soundtracks';
import { COLORS } from '../const/colors';
import { iapManager } from '../iap/iapManager';
import { gameServicesAvailable, signInToGames } from '../services/gameServices';
import { useHighscoreStore } from '../state/highscoreStore';
import { usePurchaseStore } from '../state/purchaseStore';
import { useSettingsStore } from '../state/settingsStore';
import { ChromeText, GlassButton, NeonToggle, SynthwaveBackground } from '../ui';

type RootStackParamList = {
  MainMenu: undefined;
  Play: undefined;
  Settings: undefined;
};

interface SettingsProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Settings'>;
}

export const SettingsScreen: React.FC<SettingsProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const {
    handedness,
    musicEnabled,
    soundtrack,
    sfxEnabled,
    hapticsEnabled,
    setHandedness,
    setMusicEnabled,
    setSoundtrack,
    setSfxEnabled,
    setHapticsEnabled,
    reset: resetSettings,
  } = useSettingsStore();
  const { adsRemoved } = usePurchaseStore();
  const { clearScores } = useHighscoreStore();

  const handlePurchaseRemoveAds = async () => {
    const success = await iapManager.purchaseRemoveAds();
    if (!success)
      Alert.alert(
        t('common.error', 'Error'),
        t('settings.purchaseUnavailable', 'Purchase unavailable or not completed.'),
      );
  };

  const handleRestorePurchases = async () => {
    const hasRemoveAds = await iapManager.restorePurchases();
    Alert.alert(
      t('settings.restorePurchases', 'Restore Purchases'),
      hasRemoveAds
        ? t('settings.adsRemoved', 'Ads Removed')
        : t('settings.noPurchases', 'No verified purchase could be restored.'),
    );
  };

  const handleMusicChange = (value: boolean) => {
    trackSettingChanged({
      setting: 'music_enabled',
      old_value: String(musicEnabled),
      new_value: String(value),
    });
    setMusicEnabled(value);
  };

  const handleSfxChange = (value: boolean) => {
    trackSettingChanged({
      setting: 'sfx_enabled',
      old_value: String(sfxEnabled),
      new_value: String(value),
    });
    setSfxEnabled(value);
  };

  const handleHapticsChange = (value: boolean) => {
    trackSettingChanged({
      setting: 'haptics_enabled',
      old_value: String(hapticsEnabled),
      new_value: String(value),
    });
    setHapticsEnabled(value);
  };

  const handleHandednessChange = (value: 'left' | 'right') => {
    trackSettingChanged({
      setting: 'handedness',
      old_value: handedness,
      new_value: value,
    });
    setHandedness(value);
  };

  const handleResetAll = () => {
    Alert.alert(
      t('settings.resetConfirmTitle'),
      t(
        'settings.resetGameplayMessage',
        'Reset scores and settings? Shards and owned cosmetics will be kept.',
      ),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.resetAll'),
          style: 'destructive',
          onPress: () => {
            resetSettings();
            clearScores();
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <SynthwaveBackground showStars={false} showSun={false} showHalos={false} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <GlassButton
            title="←"
            accessibilityLabel={t('common.back')}
            onPress={() => navigation.goBack()}
            variant="secondary"
            style={styles.backButton}
          />
          <ChromeText size={24}>{t('settings.title')}</ChromeText>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          {/* Audio Section */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('settings.audio')}</Text>
            <View style={styles.sectionLine} />
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>{t('settings.backgroundMusic')}</Text>
            <NeonToggle
              accessibilityLabel={t('settings.backgroundMusic')}
              value={musicEnabled}
              onValueChange={handleMusicChange}
            />
          </View>
          <Text style={[styles.settingLabel, { marginTop: 16 }]}>
            {t('settings.soundtrack', 'Soundtrack')}
          </Text>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('settings.soundtrack', 'Soundtrack')}
            style={styles.segmentedControl}
          >
            {SOUNDTRACKS.map((track) => (
              <Pressable
                key={track.id}
                accessibilityRole="radio"
                aria-checked={soundtrack === track.id}
                accessibilityLabel={track.name}
                accessibilityState={{ checked: soundtrack === track.id }}
                onPress={() => setSoundtrack(track.id)}
                style={[styles.segment, soundtrack === track.id && styles.segmentActive]}
              >
                <Text
                  style={[styles.segmentText, soundtrack === track.id && styles.segmentTextActive]}
                >
                  {track.name}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>{t('settings.soundEffects')}</Text>
            <NeonToggle
              accessibilityLabel={t('settings.soundEffects')}
              value={sfxEnabled}
              onValueChange={handleSfxChange}
            />
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>{t('settings.vibration')}</Text>
            <NeonToggle
              accessibilityLabel={t('settings.vibration')}
              value={hapticsEnabled}
              onValueChange={handleHapticsChange}
            />
          </View>

          {/* Controls Section */}
          <View style={[styles.sectionHeader, styles.sectionMargin]}>
            <Text style={styles.sectionTitle}>{t('settings.controls')}</Text>
            <View style={styles.sectionLine} />
          </View>
          <Text style={styles.settingLabel}>{t('settings.handedness')}</Text>
          <View style={styles.segmentedControl}>
            <Pressable
              style={[styles.segment, handedness === 'left' && styles.segmentActive]}
              onPress={() => handleHandednessChange('left')}
            >
              <Text style={[styles.segmentText, handedness === 'left' && styles.segmentTextActive]}>
                {t('settings.left')}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.segment, handedness === 'right' && styles.segmentActive]}
              onPress={() => handleHandednessChange('right')}
            >
              <Text
                style={[styles.segmentText, handedness === 'right' && styles.segmentTextActive]}
              >
                {t('settings.right')}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.helpText}>{t('settings.handednessHelp')}</Text>

          {gameServicesAvailable() && (
            <View style={styles.purchaseButtonContainer}>
              <GlassButton
                title={t('settings.gameSignIn', 'Sign in to game services')}
                onPress={() => {
                  void signInToGames()
                    .then((name) => {
                      Alert.alert(
                        t('settings.gameSignIn', 'Game services'),
                        name ?? t('settings.gameSignInFailed', 'Sign-in unavailable.'),
                      );
                    })
                    .catch(() =>
                      Alert.alert(
                        t('common.error', 'Error'),
                        t('settings.gameSignInFailed', 'Sign-in unavailable.'),
                      ),
                    );
                }}
                variant="secondary"
              />
            </View>
          )}

          {/* Purchases Section */}
          <View style={[styles.sectionHeader, styles.sectionMargin]}>
            <Text style={styles.sectionTitle}>{t('settings.purchases', 'Purchases')}</Text>
            <View style={styles.sectionLine} />
          </View>

          {!adsRemoved && (
            <View style={styles.purchaseButtonContainer}>
              <GlassButton
                title={t('settings.removeAds', 'Remove Ads')}
                disabled={!iapManager.isAvailable()}
                onPress={handlePurchaseRemoveAds}
                variant="primary"
              />
            </View>
          )}

          {adsRemoved && (
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>{t('settings.adsRemoved', 'Ads Removed')}</Text>
              <Text style={[styles.settingValue, styles.checkmark]}>{'\u2713'}</Text>
            </View>
          )}

          <View style={styles.purchaseButtonContainer}>
            <GlassButton
              title={t('settings.restorePurchases', 'Restore Purchases')}
              disabled={!iapManager.isAvailable()}
              onPress={handleRestorePurchases}
              variant="secondary"
            />
          </View>

          <View style={styles.purchaseButtonContainer}>
            <GlassButton title={t('settings.resetAll')} onPress={handleResetAll} variant="danger" />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundDeep,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    overflow: 'visible',
  },
  backButton: {
    minWidth: 44,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  headerSpacer: {
    width: 80,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 48,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.neonPurple,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionLine: {
    height: 1,
    backgroundColor: '#343431',
  },
  sectionMargin: {
    marginTop: 32,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#343431',
  },
  settingLabel: {
    fontSize: 16,
    color: COLORS.text,
  },
  settingValue: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
  checkmark: {
    color: COLORS.neonCyan,
    fontSize: 20,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: '#151516',
    borderRadius: 0,
    padding: 4,
    marginTop: 12,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 0,
  },
  segmentActive: {
    backgroundColor: COLORS.neonCyan,
  },
  segmentText: {
    fontSize: 16,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  segmentTextActive: {
    color: COLORS.backgroundDeep,
  },
  helpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 12,
    fontStyle: 'italic',
  },
  purchaseButtonContainer: {
    marginTop: 16,
  },
});
