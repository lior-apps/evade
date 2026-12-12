import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type React from 'react';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as analytics from '../analytics';
import { COLORS } from '../const/colors';
import { useCommerceStore } from '../state/commerceStore';
import { type FeatureFlags, useFeatureFlags } from '../state/featureFlagStore';
import { useSettingsStore } from '../state/settingsStore';
import { ChromeText, GlassButton, NeonToggle, SynthwaveBackground } from '../ui';
import {
  type DebugAnalyticsEntry,
  NUMERIC_FLAG_SPECS,
  readDebugEventLog,
  stepNumericFlag,
} from './onboardingDebug';

type RootStackParamList = {
  Settings: undefined;
  Debug: undefined;
};

interface DebugProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Debug'>;
}

type BooleanFlagKey = {
  [K in keyof FeatureFlags]: FeatureFlags[K] extends boolean ? K : never;
}[keyof FeatureFlags];

const BOOLEAN_FLAGS: readonly BooleanFlagKey[] = [
  'debugMode',
  'godMode',
  'showHitboxes',
  'analyticsConsole',
  'adsEnabled',
];

function useDebugScreen({ navigation }: DebugProps) {
  const { t } = useTranslation();
  const flags = useFeatureFlags();
  const setHasSeenTutorial = useSettingsStore((state) => state.setHasSeenTutorial);
  const addShards = useCommerceStore((state) => state.addShards);
  const [events, setEvents] = useState<DebugAnalyticsEntry[] | null>(() =>
    readDebugEventLog(analytics, 50),
  );
  const refreshEvents = useCallback(() => {
    setEvents(readDebugEventLog(analytics, 50));
  }, []);
  const handleResetTutorial = () => {
    setHasSeenTutorial(false);
    Alert.alert(t('debug.resetTutorial'), t('debug.resetTutorialDone'));
  };
  const handleAddDiamonds = () => {
    addShards(1000, 'score');
    const balance = useCommerceStore.getState().balance;
    Alert.alert(t('debug.addDiamonds'), t('debug.addDiamondsDone', { balance }));
  };
  const renderStepper = createDebugStepper(flags, t);
  return {
    t,
    navigation,
    flags,
    renderStepper,
    handleResetTutorial,
    handleAddDiamonds,
    events,
    refreshEvents,
  };
}

export const DebugScreen: React.FC<DebugProps> = (props) => {
  const view = useDebugScreen(props);

  return (
    <View style={styles.container}>
      <SynthwaveBackground />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <GlassButton
            title="←"
            accessibilityLabel={view.t('common.back')}
            onPress={() => view.navigation.goBack()}
            variant="secondary"
            style={styles.backButton}
          />
          <ChromeText size={24}>{view.t('debug.title')}</ChromeText>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          <DebugFlags view={view} />
          {/* Actions */}
          <View style={[styles.sectionHeader, styles.sectionMargin]}>
            <Text style={styles.sectionTitle}>{view.t('debug.actionsSection')}</Text>
            <View style={styles.sectionLine} />
          </View>

          <View style={styles.actionButton}>
            <GlassButton
              title={view.t('debug.resetTutorial')}
              onPress={view.handleResetTutorial}
              variant="secondary"
              style={styles.borderedButton}
            />
          </View>
          <View style={styles.actionButton}>
            <GlassButton
              title={view.t('debug.addDiamonds')}
              onPress={view.handleAddDiamonds}
              variant="primary"
            />
          </View>

          {/* Analytics Log */}
          <View style={[styles.sectionHeader, styles.sectionMargin]}>
            <View style={styles.analyticsHeaderRow}>
              <Text style={styles.sectionTitle}>{view.t('debug.analyticsSection')}</Text>
              {view.events !== null && (
                <GlassButton
                  title={view.t('debug.refresh')}
                  onPress={view.refreshEvents}
                  variant="secondary"
                  style={styles.refreshButton}
                />
              )}
            </View>
            <View style={styles.sectionLine} />
          </View>

          {(() => {
            if (view.events === null) {
              return <Text style={styles.mutedText}>{view.t('debug.analyticsUnavailable')}</Text>;
            }
            if (view.events.length === 0) {
              return <Text style={styles.mutedText}>{view.t('debug.noEvents')}</Text>;
            }
            return (
              <ScrollView style={styles.eventList} nestedScrollEnabled>
                {[...view.events].reverse().map((entry) => (
                  <View
                    key={entry.id ?? `${entry.name}-${entry.timestamp}`}
                    style={styles.eventRow}
                  >
                    <View style={styles.eventTop}>
                      <Text style={styles.eventName}>{entry.name}</Text>
                      {entry.timestamp !== undefined && (
                        <Text style={styles.eventTime}>{String(entry.timestamp)}</Text>
                      )}
                    </View>
                    {entry.params && Object.keys(entry.params).length > 0 && (
                      <Text style={styles.eventParams}>{JSON.stringify(entry.params)}</Text>
                    )}
                  </View>
                ))}
              </ScrollView>
            );
          })()}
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
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    minWidth: 44,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  headerSpacer: {
    width: 44,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 48,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionMargin: {
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.chromeGold,

    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionLine: {
    height: 1,
    backgroundColor: COLORS.gridLines,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gridLines,
  },
  label: {
    fontSize: 16,
    color: COLORS.textPrimary,
    flex: 1,
    paddingRight: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepButton: {
    minWidth: 44,
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.gridLines,
    backgroundColor: COLORS.backgroundPanel,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 0,
  },
  stepButtonDimmed: {
    opacity: 0.4,
  },
  stepButtonText: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  stepperValue: {
    minWidth: 56,
    textAlign: 'center',
    color: COLORS.chromeGold,
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  actionButton: {
    marginTop: 16,
  },
  borderedButton: {
    borderWidth: 1,
    borderColor: COLORS.gridLines,
  },
  analyticsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  refreshButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  mutedText: {
    color: COLORS.textMuted,
    fontSize: 14,
    paddingVertical: 8,
  },
  eventList: {
    maxHeight: 280,
    borderWidth: 1,
    borderColor: COLORS.gridLines,
    backgroundColor: COLORS.backgroundPanel,
  },
  eventRow: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gridLines,
  },
  eventTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  eventName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  eventTime: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  eventParams: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
});

function createDebugStepper(
  flags: ReturnType<typeof useFeatureFlags.getState>,
  t: ReturnType<typeof useTranslation>['t'],
) {
  return (key: 'enemySpeedMultiplier' | 'startAtSeconds', formattedValue: string) => {
    const spec = NUMERIC_FLAG_SPECS[key];
    const current = flags[key];
    const label = t(`debug.flags.${key}`);
    const atMin = current <= spec.min;
    const atMax = current >= spec.max;

    return (
      <View key={key} style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.stepper}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('debug.decrease', { label })}
            accessibilityState={{ disabled: atMin }}
            disabled={atMin}
            onPress={() => flags.setFlag(key, stepNumericFlag(current, -1, spec))}
            style={({ pressed }) => [
              styles.stepButton,
              (atMin || pressed) && styles.stepButtonDimmed,
            ]}
          >
            <Text style={styles.stepButtonText}>−</Text>
          </Pressable>
          <Text style={styles.stepperValue}>{formattedValue}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('debug.increase', { label })}
            accessibilityState={{ disabled: atMax }}
            disabled={atMax}
            onPress={() => flags.setFlag(key, stepNumericFlag(current, 1, spec))}
            style={({ pressed }) => [
              styles.stepButton,
              (atMax || pressed) && styles.stepButtonDimmed,
            ]}
          >
            <Text style={styles.stepButtonText}>+</Text>
          </Pressable>
        </View>
      </View>
    );
  };
}

function DebugFlags({ view }: { view: ReturnType<typeof useDebugScreen> }) {
  return (
    <>
      {/* Feature Flags */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{view.t('debug.flagsSection')}</Text>
        <View style={styles.sectionLine} />
      </View>

      {BOOLEAN_FLAGS.map((key) => {
        const label = view.t(`debug.flags.${key}`);
        return (
          <View key={key} style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            <NeonToggle
              accessibilityLabel={label}
              value={view.flags[key]}
              onValueChange={(value) => view.flags.setFlag(key, value)}
            />
          </View>
        );
      })}

      {view.renderStepper('enemySpeedMultiplier', `${view.flags.enemySpeedMultiplier.toFixed(2)}x`)}
      {view.renderStepper('startAtSeconds', `${view.flags.startAtSeconds}s`)}

      <View style={styles.actionButton}>
        <GlassButton
          title={view.t('debug.resetFlags')}
          onPress={view.flags.resetFlags}
          variant="danger"
        />
      </View>
    </>
  );
}
