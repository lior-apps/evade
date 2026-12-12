import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountControls } from '../account/AccountControls';
import { adManager } from '../ads/adManager';
import { getSoundtrack, SOUNDTRACKS } from '../audio/soundtracks';
import { themed } from '../const/colors';
import { iapManager } from '../iap/iapManager';
import { gameServicesAvailable, signInToGames } from '../services/gameServices';
import { useHighscoreStore } from '../state/highscoreStore';
import { usePurchaseStore } from '../state/purchaseStore';
import { useSettingsStore } from '../state/settingsStore';
import { GlassButton } from '../ui';
import { AboutSection } from '../ui/AboutSection';
import { HelpButton } from '../ui/HelpButton';
import { usePaywall } from '../ui/Paywall';
import { Group, Row } from '../ui/SettingsRow';
import { openFeedbackSheet } from '../ui/ShakeFeedback';
import { useTrackingExplanation } from '../ui/TrackingExplanation';
import { isWeb } from '../utils/environment';

type RootStackParamList = {
  MainMenu: undefined;
  Play: undefined;
  Settings: undefined;
  Tutorial: { replay?: boolean } | undefined;
  Debug: undefined;
};

interface SettingsProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Settings'>;
}

const support = 'https://liorp.dev/evade/';
const review = Platform.select({
  ios: 'https://apps.apple.com/app/id6846003344?action=write-review',
  default: 'https://play.google.com/store/apps/details?id=com.liorpolak.evade',
});

export function SettingsScreen({ navigation }: SettingsProps) {
  const styles = useStyles();

  const { t } = useTranslation();

  const owned = usePurchaseStore((state) => state.adsRemoved);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <GlassButton
          testID="settings.back"
          title="←"
          accessibilityLabel={t('common.back')}
          onPress={() => navigation.goBack()}
          variant="secondary"
        />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityRole="header"
          style={styles.title}
        >
          {t('settings.title')}
        </Text>
        <View style={{ width: 48 }} />
      </View>
      <ScrollView testID="settings.scroll" contentContainerStyle={styles.list}>
        <Group title="Plan">
          <Row icon="plan" title={owned ? t('settings.adsRemoved', 'Ads Removed') : 'Free'}>
            {!owned && !isWeb && (
              <GlassButton
                style={{ maxWidth: '60%', marginVertical: 8, borderRadius: 9 }}
                testID="settings.paywall"
                title={t('settings.removeAds', 'Remove Ads')}
                onPress={() => usePaywall.getState().open('settings')}
              />
            )}
          </Row>
        </Group>
        <AppearanceOptions />
        <Preferences navigation={navigation} />
        <Privacy />
        <Support />
        <Group title={t('settings.purchases', 'Purchases')}>
          <Row
            icon="reset"
            testID="settings.restore"
            title={t('settings.restorePurchases', 'Restore Purchases')}
            onPress={async () =>
              Alert.alert(
                t('settings.restorePurchases', 'Restore Purchases'),
                await iapManager.restorePurchases(),
              )
            }
          />
        </Group>
        <AboutSection />
      </ScrollView>
    </SafeAreaView>
  );
}
function AppearanceOptions() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { appearance, setAppearance } = useSettingsStore();
  return (
    <Group title={t('settings.appearance')}>
      <View style={styles.options}>
        {(['system', 'light', 'dark'] as const).map((mode) => {
          const selected = appearance === mode;
          return (
            <Pressable
              key={mode}
              testID={`settings.appearance.${mode}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setAppearance(mode)}
              style={[styles.option, selected && styles.selected]}
            >
              <Text style={[styles.choice, selected && styles.selectedText]}>
                {t(`settings.${mode}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Group>
  );
}
const useStyles = themed((colors) => ({
  options: { flexDirection: 'row', flexWrap: 'wrap', padding: 6, gap: 6 },
  option: {
    flexGrow: 1,
    flexBasis: 78,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    paddingVertical: 8,
  },
  selected: { backgroundColor: colors.textPrimary },
  choice: { color: colors.textPrimary, fontSize: 16, textAlign: 'center' },
  selectedText: { color: colors.backgroundDeep, fontWeight: '700' },
  container: { flex: 1, backgroundColor: colors.backgroundDeep },
  header: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  title: {
    flexShrink: 1,
    color: colors.textPrimary,
    fontSize: 19,
    fontWeight: '600',
    textAlign: 'center',
  },
  list: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    padding: 16,
    gap: 24,
    paddingBottom: 48,
  },
}));
function createResetGameplay(
  t: ReturnType<typeof useTranslation>['t'],
  settingsStore: ReturnType<typeof useSettingsStore.getState>,
  clearScores: () => void,
) {
  return () => {
    Alert.alert(
      t('settings.resetConfirmTitle'),
      t(
        'settings.resetGameplayMessage',
        'Reset scores and settings? Diamonds and owned cosmetics will be kept.',
      ),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.resetAll'),
          style: 'destructive',
          onPress: () => {
            settingsStore.reset();
            clearScores();
          },
        },
      ],
    );
  };
}

function GameServices({ t }: { t: ReturnType<typeof useTranslation>['t'] }) {
  const signInMessage = t(
    'settings.gameSignInFailed',
    Platform.OS === 'ios' ? 'Sign in to Game Center in iOS Settings.' : 'Sign in to Play Games.',
  );
  return (
    <Row
      icon="play"
      title={t('settings.gameServices', 'Game services')}
      onPress={() => {
        void signInToGames()
          .then((name) => {
            Alert.alert(t('settings.gameServices', 'Game services'), name ?? signInMessage);
          })
          .catch(() => Alert.alert(t('common.error', 'Error'), signInMessage));
      }}
    />
  );
}

function Preferences({ navigation }: SettingsProps) {
  const { t } = useTranslation();
  const s = useSettingsStore();
  const showDebugRow = __DEV__;
  return (
    <Group title="Preferences">
      <AudioRows />
      <Row
        icon="hand"
        title={t('settings.handedness')}
        value={t(`settings.${s.handedness}`)}
        onPress={() => s.setHandedness(s.handedness === 'left' ? 'right' : 'left')}
      >
        <HelpButton
          topic="Handedness"
          text={t('settings.handednessHelp')}
          testID="settings.help.handedness"
        />
      </Row>
      <Row
        icon="play"
        title={t('settings.replayTutorial')}
        testID="settings.tutorial"
        onPress={() => navigation.navigate('Tutorial', { replay: true })}
      />
      {showDebugRow && (
        <Row icon="code" title={t('settings.debug')} onPress={() => navigation.navigate('Debug')} />
      )}
      <Row
        icon="reset"
        title={t('settings.resetAll')}
        danger
        onPress={createResetGameplay(t, s, useHighscoreStore.getState().clearScores)}
      />
    </Group>
  );
}
function AudioRows() {
  const { t } = useTranslation();
  const s = useSettingsStore();
  return (
    <>
      {' '}
      <Row
        icon="music"
        title={t('settings.backgroundMusic')}
        toggle={s.musicEnabled}
        onToggle={s.setMusicEnabled}
      />
      <Row
        icon="sliders"
        title={t('settings.soundtrack', 'Soundtrack')}
        value={getSoundtrack(s.soundtrack).name}
        onPress={() =>
          Alert.alert(
            t('settings.soundtrack', 'Soundtrack'),
            undefined,
            SOUNDTRACKS.map((track) => ({
              text: track.name,
              onPress: () => s.setSoundtrack(track.id),
            })),
            { cancelable: true },
          )
        }
      />
      <Row
        icon="sound"
        title={t('settings.soundEffects')}
        toggle={s.sfxEnabled}
        onToggle={s.setSfxEnabled}
      />
      <Row
        icon="phone"
        title={t('settings.vibration')}
        toggle={s.hapticsEnabled}
        onToggle={s.setHapticsEnabled}
      />
    </>
  );
}
function Privacy() {
  const { t } = useTranslation();
  return (
    <Group title="Privacy">
      <Row
        icon="privacy"
        testID="settings.tracking"
        title="Ad preferences"
        onPress={() => useTrackingExplanation.getState().open()}
      />
      {adManager.privacyOptionsRequired && (
        <Row
          icon="sliders"
          title={t('settings.adPrivacy')}
          onPress={() =>
            void adManager
              .showPrivacyOptions()
              .catch(() =>
                Alert.alert(
                  'Privacy options unavailable',
                  'Could not open privacy choices. Try again later.',
                ),
              )
          }
        />
      )}
      {gameServicesAvailable() && <GameServices t={t} />}
      <AccountControls />
    </Group>
  );
}
function Support() {
  const s = useSettingsStore();
  return (
    <Group title="Support">
      <Row
        icon="mail"
        title="Send feedback"
        testID="settings.about.feedback"
        onPress={openFeedbackSheet}
      />
      <Row
        icon="phone"
        title="Shake to send feedback"
        toggle={s.shakeFeedbackEnabled}
        onToggle={s.setShakeFeedbackEnabled}
      />
      <Row
        icon="star"
        title="Rate Evade"
        onPress={() =>
          void Linking.openURL(review).catch(() => Alert.alert('Could not open the store.'))
        }
      />
      <Row
        icon="share"
        title="Share Evade"
        onPress={() =>
          void Share.share({ message: `Evade ${support}` }).catch(() =>
            Alert.alert('Could not share Evade.'),
          )
        }
      />
      <Row
        icon="help"
        title="Get help"
        onPress={() => void Linking.openURL(support).catch(() => Alert.alert('Get help', support))}
      />
    </Group>
  );
}
