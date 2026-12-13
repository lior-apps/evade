import { type Flags as KitFlags, resolveFlags } from '@lior-apps/app-kit';
import { NativeModules, Platform, Settings } from 'react-native';
import { warn } from '../utils/diagnostics';
import { isExpoGo, isWeb } from '../utils/environment';

// Defaults from app-machine/firebase/remoteconfig.template.json, including app_evade conditions.
export const FLAG_DEFAULTS = {
  ff_accounts: true,
  ads_banner_enabled: true,
  ads_interstitial_enabled: true,
  ads_interstitial_after_tasks: 3,
  ads_interstitial_min_session: 2,
  ads_interstitial_min_interval_s: 90,
  ads_interstitial_daily_cap: 8,
  ads_rewarded_enabled: true,
  paywall_variant: 'a',
  paywall_default_plan: 'yearly',
  paywall_auto_after_tasks: 0,
  rating_prompt_after_tasks: 5,
  sale_label: '',
  sale_percent: 0,
  sale_ends: '',
  sale_product: 'yearly',
} as const;
const defaults: KitFlags = {
  ads_banner_enabled: FLAG_DEFAULTS.ads_banner_enabled,
  ads_interstitial_enabled: FLAG_DEFAULTS.ads_interstitial_enabled,
  ads_rewarded_enabled: FLAG_DEFAULTS.ads_rewarded_enabled,
  interstitial_after_tasks: FLAG_DEFAULTS.ads_interstitial_after_tasks,
  interstitial_min_interval_s: FLAG_DEFAULTS.ads_interstitial_min_interval_s,
  interstitial_min_session: FLAG_DEFAULTS.ads_interstitial_min_session,
  interstitial_daily_cap: FLAG_DEFAULTS.ads_interstitial_daily_cap,
  paywall_variant: FLAG_DEFAULTS.paywall_variant,
  paywall_default_plan: FLAG_DEFAULTS.paywall_default_plan,
  paywall_auto_after_tasks: FLAG_DEFAULTS.paywall_auto_after_tasks,
  paywall_auto_second_after_tasks: 0,
  rating_prompt_after_tasks: FLAG_DEFAULTS.rating_prompt_after_tasks,
};
type FlagKey = keyof typeof FLAG_DEFAULTS;
type RawFlags = Partial<Record<FlagKey, unknown>>;
export type Flags = ReturnType<typeof getRemoteFlags>;
function isFlagKey(key: string): key is FlagKey {
  return key in FLAG_DEFAULTS;
}

function rawStrings(values: RawFlags) {
  const raw: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === 'string' && value.trim()) raw[key] = value;
    if (typeof value === 'number' || typeof value === 'boolean') raw[key] = String(value);
  }
  return raw;
}

let remote: RawFlags = {};
let overrides: RawFlags = {};
// Launch overrides: iOS UserDefaults, Android intent extras (force-stop before relaunch).
const androidLaunch = Platform.OS === 'android' ? (NativeModules?.EvadeLaunchFlags ?? {}) : {};
export function setFlagOverrides(values: RawFlags): void {
  overrides = values;
}
export function isUITest(): boolean {
  const value = Platform.OS === 'ios' ? Settings.get('uitest') : androidLaunch.uitest;
  return value === true || value === 'true' || value === 'YES';
}
export function getRemoteFlags() {
  const launch: RawFlags = {};
  if (Platform.OS === 'ios' || Platform.OS === 'android')
    for (const key of Object.keys(FLAG_DEFAULTS).filter(isFlagKey)) {
      const value = Platform.OS === 'ios' ? Settings.get(`rc.${key}`) : androidLaunch[`rc.${key}`];
      if (value !== undefined && value !== null) launch[key] = value;
    }
  const raw = rawStrings({ ...remote, ...overrides, ...launch });
  const percent = Number(raw.sale_percent);
  return {
    ...resolveFlags(raw, defaults),
    ff_accounts: raw.ff_accounts !== 'false',
    sale_label: raw.sale_label?.trim().slice(0, 80) ?? '',
    sale_percent: Number.isFinite(percent) ? Math.max(0, Math.min(99, Math.floor(percent))) : 0,
    sale_ends: raw.sale_ends ?? '',
    sale_product: raw.sale_product === 'removeads' ? 'removeads' : 'yearly',
  };
}
export async function initializeFlags(): Promise<() => void> {
  if (isWeb || isExpoGo || isUITest()) return () => {};
  try {
    const {
      getApps,
    }: typeof import('@react-native-firebase/app') = require('@react-native-firebase/app');
    if (!getApps().length) return () => {};
    const {
      getRemoteConfig,
      setDefaults,
      setConfigSettings,
      activate,
      fetchAndActivate,
      getAll,
      onConfigUpdate,
    }: typeof import('@react-native-firebase/remote-config') = require('@react-native-firebase/remote-config');
    const config = getRemoteConfig();
    await setDefaults(config, { ...FLAG_DEFAULTS });
    await setConfigSettings(config, { minimumFetchIntervalMillis: __DEV__ ? 0 : 3600000 });
    const read = () => {
      remote = Object.fromEntries(
        Object.entries(getAll(config)).map(([key, value]) => [key, value.asString()]),
      );
    };
    await activate(config);
    read();
    const unsubscribe = onConfigUpdate(config, {
      next: () => {
        void activate(config).then(read).catch(warn);
      },
      error: warn,
      complete: () => {},
    });
    void fetchAndActivate(config).then(read).catch(warn);
    return unsubscribe;
  } catch (error) {
    warn('Remote Config unavailable; using defaults', error);
    return () => {};
  }
}
