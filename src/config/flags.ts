import { NativeModules, Platform, Settings } from 'react-native';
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
export type Flags = {
  [K in keyof typeof FLAG_DEFAULTS]: (typeof FLAG_DEFAULTS)[K] extends boolean
    ? boolean
    : (typeof FLAG_DEFAULTS)[K] extends number
      ? number
      : string;
};
type FlagKey = keyof Flags;
function isFlagKey(key: string): key is FlagKey {
  return key in FLAG_DEFAULTS;
}
function numericLimits(key: FlagKey): [number, number] {
  if (key === 'sale_percent') return [0, 99];
  if (key === 'ads_interstitial_min_interval_s') return [60, 86400];
  if (key === 'ads_interstitial_daily_cap') return [0, 8];
  if (key === 'ads_interstitial_after_tasks' || key === 'ads_interstitial_min_session')
    return [1, 10000];
  return [0, 10000];
}
function sanitizeFlag(key: FlagKey, value: unknown): string | number | boolean {
  const fallback = FLAG_DEFAULTS[key];
  if (typeof fallback === 'boolean') {
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false') return false;
    return fallback;
  }
  if (typeof fallback === 'number') {
    const n = numericValue(value);
    const [min, max] = numericLimits(key);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
  }
  return sanitizeString(key, value);
}
function sanitizeString(key: FlagKey, value: unknown): string {
  const fallback = String(FLAG_DEFAULTS[key]);
  if (typeof value !== 'string') return fallback;
  if (key === 'sale_label') return value.trim().slice(0, 80);
  if (key === 'sale_ends') return value;
  const allowed = key === 'paywall_variant' ? ['a', 'b'] : ['yearly', 'monthly', 'removeads'];
  if (key === 'sale_product') return ['yearly', 'removeads'].includes(value) ? value : fallback;
  return allowed.includes(value) ? value : fallback;
}

export function sanitizeFlags(values: Partial<Record<FlagKey, unknown>>): Flags {
  const result: Flags = { ...FLAG_DEFAULTS };
  for (const key of Object.keys(FLAG_DEFAULTS).filter(isFlagKey)) {
    Object.assign(result, { [key]: sanitizeFlag(key, values[key]) });
  }
  return result;
}
let remote: Partial<Record<FlagKey, unknown>> = {};
let overrides: Partial<Record<FlagKey, unknown>> = {};
// Launch overrides: iOS UserDefaults, Android intent extras (force-stop before relaunch).
const androidLaunch = Platform.OS === 'android' ? (NativeModules?.EvadeLaunchFlags ?? {}) : {};
export function setFlagOverrides(values: Partial<Record<FlagKey, unknown>>): void {
  overrides = values;
}
export function isUITest(): boolean {
  const value = Platform.OS === 'ios' ? Settings.get('uitest') : androidLaunch.uitest;
  return value === true || value === 'true' || value === 'YES';
}
export function getRemoteFlags(): Flags {
  const launch: Partial<Record<FlagKey, unknown>> = {};
  if (Platform.OS === 'ios' || Platform.OS === 'android')
    for (const key of Object.keys(FLAG_DEFAULTS).filter(isFlagKey)) {
      const value = Platform.OS === 'ios' ? Settings.get(`rc.${key}`) : androidLaunch[`rc.${key}`];
      if (value !== undefined && value !== null) launch[key] = value;
    }
  return sanitizeFlags({ ...remote, ...overrides, ...launch });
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
        void activate(config).then(read).catch(console.warn);
      },
      error: console.warn,
      complete: () => {},
    });
    void fetchAndActivate(config).then(read).catch(console.warn);
    return unsubscribe;
  } catch (error) {
    console.warn('Remote Config unavailable; using defaults', error);
    return () => {};
  }
}

function numericValue(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim()) return Number(value);
  return NaN;
}
