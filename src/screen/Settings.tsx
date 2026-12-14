import Ionicons from '@expo/vector-icons/Ionicons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountControls } from '../account/AccountControls';
import { adManager } from '../ads/adManager';
import { getSoundtrack, SOUNDTRACKS } from '../audio/soundtracks';
import { themed, useColors } from '../const/colors';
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

type Translate = ReturnType<typeof useTranslation>['t'];

const support = 'https://liorp.dev/evade/';
const review = Platform.select({
  ios: 'https://apps.apple.com/app/id6846003344?action=write-review',
  default: 'https://play.google.com/store/apps/details?id=com.liorpolak.evade',
});
const appearanceModes = ['system', 'light', 'dark'] as const;

export function SettingsScreen({ navigation }: SettingsProps) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.container}>
      <SettingsHeader onBack={() => navigation.goBack()} />
      <ScrollView testID="settings.scroll" contentContainerStyle={styles.list}>
        <PlanSection />
        <Preferences navigation={navigation} />
        <Privacy />
        <Support />
        <Purchases />
        <AboutSection />
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingsHeader({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.header}>
      <GlassButton
        testID="settings.back"
        title="←"
        accessibilityLabel={t('common.back')}
        onPress={onBack}
        variant="secondary"
      />
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={2}
        style={styles.title}
      >
        {t('settings.title')}
      </Text>
      <View style={styles.balance} importantForAccessibility="no" />
    </View>
  );
}

function PlanSection() {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const isPro = usePurchaseStore((state) => state.isPro);
  const plan = usePurchaseStore((state) => state.plan);
  const adsRemoved = usePurchaseStore((state) => state.adsRemoved);
  let title = t('settings.free');
  if (isPro) title = plan === 'pro_monthly' ? t('settings.proMonthly') : t('settings.proYearly');
  else if (adsRemoved) title = t('settings.adsRemoved');
  const stacked = fontScale >= 1.3;
  return (
    <Group title={t('settings.plan')}>
      {stacked && !isPro ? (
        <View>
          <Row icon="plan" title={title} />
          <SeeProButton stacked />
        </View>
      ) : (
        <Row icon="plan" title={title}>
          {!isPro && <SeeProButton />}
        </Row>
      )}
    </Group>
  );
}

function SeeProButton({ stacked }: { stacked?: boolean } = { stacked: false }) {
  const { t } = useTranslation();
  const styles = useStyles();
  if (isWeb) return null;
  const label = t('settings.seePro');
  return (
    <Pressable
      testID="settings.paywall"
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => usePaywall.getState().open('settings')}
      style={[styles.removeAds, stacked && styles.removeAdsStacked]}
    >
      <Text
        maxFontSizeMultiplier={1.6}
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={styles.removeAdsText}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Preferences({ navigation }: SettingsProps) {
  const { t } = useTranslation();
  return (
    <Group title={t('settings.preferences')}>
      <AppearanceOptions />
      <AudioRows />
      <HandednessRow />
      <Row
        icon="play"
        title={t('settings.replayTutorial')}
        testID="settings.tutorial"
        link="internal"
        onPress={() => navigation.navigate('Tutorial', { replay: true })}
      />
      <DebugRow navigation={navigation} />
      <ResetRow />
    </Group>
  );
}

function AppearanceOptions() {
  const { t } = useTranslation();
  const styles = useAppearanceStyles();
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  const appearance = useSettingsStore((state) => state.appearance);
  const setAppearance = useSettingsStore((state) => state.setAppearance);
  const stacked = fontScale >= 1.3;
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View
          style={styles.icon}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Ionicons
            name="contrast-outline"
            size={19}
            color={colors.accent}
            allowFontScaling={false}
          />
        </View>
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          maxFontSizeMultiplier={2}
          style={styles.label}
        >
          {t('settings.appearance')}
        </Text>
      </View>
      <View style={stacked ? styles.column : styles.choices}>
        {appearanceModes.map((mode) => (
          <AppearanceChoice
            key={mode}
            mode={mode}
            selected={appearance === mode}
            stacked={stacked}
            onSelect={setAppearance}
          />
        ))}
      </View>
    </View>
  );
}

function AppearanceChoice({
  mode,
  selected,
  stacked,
  onSelect,
}: {
  mode: (typeof appearanceModes)[number];
  selected: boolean;
  stacked: boolean;
  onSelect: (mode: (typeof appearanceModes)[number]) => void;
}) {
  const { t } = useTranslation();
  const styles = useAppearanceStyles();
  const name = t(`settings.${mode}`);
  return (
    <Pressable
      testID={`settings.appearance.${mode}`}
      accessibilityRole="button"
      accessibilityLabel={`${t('settings.appearance')}, ${name}`}
      accessibilityState={{ selected }}
      onPress={() => onSelect(mode)}
      style={[styles.option, !stacked && styles.optionShare, selected && styles.selected]}
    >
      <Text
        maxFontSizeMultiplier={2}
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={[styles.choice, selected && styles.selectedText]}
      >
        {name}
      </Text>
    </Pressable>
  );
}

function AudioRows() {
  const { t } = useTranslation();
  const s = useSettingsStore();
  return (
    <>
      <Row
        icon="music"
        title={t('settings.backgroundMusic')}
        toggle={s.musicEnabled}
        onToggle={s.setMusicEnabled}
      />
      <Row
        icon="sliders"
        title={t('settings.soundtrack')}
        value={getSoundtrack(s.soundtrack).name}
        onPress={() =>
          Alert.alert(
            t('settings.soundtrack'),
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

function HandednessRow() {
  const { t } = useTranslation();
  const handedness = useSettingsStore((state) => state.handedness);
  const setHandedness = useSettingsStore((state) => state.setHandedness);
  return (
    <Row
      icon="hand"
      title={t('settings.handedness')}
      value={t(`settings.${handedness}`)}
      onPress={() => setHandedness(handedness === 'left' ? 'right' : 'left')}
    >
      <HelpButton
        topic={t('settings.handednessTopic')}
        text={t('settings.handednessHelp')}
        testID="settings.help.handedness"
      />
    </Row>
  );
}

function DebugRow({ navigation }: Pick<SettingsProps, 'navigation'>) {
  const { t } = useTranslation();
  const showDebugRow = __DEV__;
  if (!showDebugRow) return null;
  return (
    <Row
      icon="code"
      title={t('settings.debug')}
      link="internal"
      onPress={() => navigation.navigate('Debug')}
    />
  );
}

function ResetRow() {
  const { t } = useTranslation();
  return <Row icon="reset" title={t('settings.resetAll')} danger onPress={() => confirmReset(t)} />;
}

function confirmReset(t: Translate) {
  Alert.alert(t('settings.resetConfirmTitle'), t('settings.resetConfirmMessage'), [
    { text: t('common.cancel'), style: 'cancel' },
    {
      text: t('settings.resetAll'),
      style: 'destructive',
      onPress: () => {
        useSettingsStore.getState().reset();
        useHighscoreStore.getState().clearScores();
      },
    },
  ]);
}

function Privacy() {
  const { t } = useTranslation();
  return (
    <Group title={t('settings.privacy')}>
      <Row
        icon="privacy"
        testID="settings.tracking"
        title={t('common.adPreferences')}
        link="internal"
        onPress={() => useTrackingExplanation.getState().open()}
      />
      <AdPrivacyRow />
      {gameServicesAvailable() && <GameServices />}
      <AccountControls />
    </Group>
  );
}

function AdPrivacyRow() {
  const { t } = useTranslation();
  if (!adManager.privacyOptionsRequired) return null;
  return (
    <Row
      icon="sliders"
      title={t('settings.adPrivacy')}
      onPress={() => {
        void adManager.showPrivacyOptions().catch(() => {
          Alert.alert(t('settings.privacyOptionsUnavailable'), t('settings.privacyOptionsMessage'));
        });
      }}
    />
  );
}

function GameServices() {
  const { t } = useTranslation();
  const signInMessage =
    Platform.OS === 'ios' ? t('settings.gameSignInIos') : t('settings.gameSignInAndroid');
  return (
    <Row
      icon="play"
      title={t('settings.gameServices')}
      onPress={() => {
        void signInToGames()
          .then((name) => {
            Alert.alert(t('settings.gameServices'), name ?? signInMessage);
          })
          .catch(() => Alert.alert(t('common.error'), signInMessage));
      }}
    />
  );
}

function Support() {
  const { t } = useTranslation();
  const enabled = useSettingsStore((state) => state.shakeFeedbackEnabled);
  const setEnabled = useSettingsStore((state) => state.setShakeFeedbackEnabled);
  const rate = Platform.OS === 'ios' ? t('common.rateEvade') : t('common.rateEvadePlay');
  return (
    <Group title={t('settings.support')}>
      <Row
        icon="mail"
        title={t('settings.sendFeedback')}
        testID="settings.about.feedback"
        onPress={openFeedbackSheet}
      />
      <Row
        icon="phone"
        title={t('settings.shakeToSendFeedback')}
        toggle={enabled}
        onToggle={setEnabled}
      />
      <Row icon="star" title={rate} link="external" onPress={() => openReview(t)} />
      <Row
        icon="share"
        title={t('common.shareEvade')}
        link="external"
        onPress={() => shareEvade(t)}
      />
      <Row
        icon="help"
        title={t('common.helpAndSupport')}
        link="external"
        onPress={() => openHelp(t)}
      />
    </Group>
  );
}

function openReview(t: Translate) {
  if (!review) return;
  void Linking.openURL(review).catch(() => Alert.alert(t('common.couldNotOpenStore')));
}

function shareEvade(t: Translate) {
  void Share.share({ message: `Evade ${support}` }).catch(() =>
    Alert.alert(t('common.couldNotShare')),
  );
}

function openHelp(t: Translate) {
  void Linking.openURL(support).catch(() => Alert.alert(t('common.helpAndSupport'), support));
}

function Purchases() {
  const { t } = useTranslation();
  return (
    <Group title={t('settings.purchases')}>
      <Row
        icon="reset"
        testID="settings.restore"
        title={t('settings.restorePurchases')}
        onPress={() => {
          void restorePurchases(t);
        }}
      />
    </Group>
  );
}

async function restorePurchases(t: Translate) {
  Alert.alert(t('settings.restorePurchases'), await iapManager.restorePurchases());
}

const useStyles = themed((colors) => ({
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
    flex: 1,
    color: colors.textPrimary,
    fontFamily: 'HazardDisplay',
    fontSize: 19,
    textAlign: 'center',
  },
  balance: { width: 48 },
  list: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    padding: 16,
    gap: 24,
    paddingBottom: 48,
  },
  removeAds: {
    minHeight: 44,
    flexShrink: 1,
    maxWidth: '70%',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: colors.action,
  },
  removeAdsStacked: {
    maxWidth: '100%',
    marginHorizontal: 12,
    marginBottom: 12,
    alignSelf: 'stretch',
  },
  removeAdsText: {
    color: colors.onAction,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
}));

const useAppearanceStyles = themed((colors) => ({
  wrap: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.gridLines,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.accent}20`,
  },
  label: { color: colors.textPrimary, fontSize: 16, flex: 1, flexShrink: 1, minWidth: 0 },
  choices: { flexDirection: 'row', alignItems: 'stretch', gap: 6 },
  column: { flexDirection: 'column', gap: 6 },
  option: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  optionShare: { flex: 1 },
  selected: { backgroundColor: colors.textPrimary },
  choice: { color: colors.textPrimary, fontSize: 16, textAlign: 'center' },
  selectedText: { color: colors.backgroundDeep, fontWeight: '700' },
}));
