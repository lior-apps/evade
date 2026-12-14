const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, imports = {}, extra = {}) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      exports,
      require: (name) => (name === '../utils/diagnostics' ? { warn() {} } : imports[name]),
      console,
      __DEV__: true,
      ...extra,
    },
  );
  return exports;
}
function setup({ settings = {}, apps = [{}], platform = 'ios', androidExtras = {} } = {}) {
  const calls = [];
  let observer;
  let values = {};
  const flags = load('src/config/flags.ts', {
    '@lior-apps/app-kit': require('@lior-apps/app-kit'),
    'react-native': {
      Platform: { OS: platform },
      Settings: { get: (key) => settings[key] },
      NativeModules: { EvadeLaunchFlags: androidExtras },
    },
    '../utils/environment': { isWeb: false, isExpoGo: false },
    '@react-native-firebase/app': { getApps: () => apps },
    '@react-native-firebase/remote-config': {
      getRemoteConfig: () => ({}),
      setDefaults: async () => calls.push('defaults'),
      setConfigSettings: async (_, config) => calls.push(config.minimumFetchIntervalMillis),
      activate: async () => calls.push('activate'),
      getAll: () => values,
      fetchAndActivate: async () => calls.push('fetch'),
      onConfigUpdate: (_, obs) => {
        observer = obs;
        calls.push('listen');
        return () => calls.push('stop');
      },
    },
  });
  return {
    flags,
    calls,
    update: async () => {
      values = { ads_interstitial_daily_cap: { asString: () => '2' } };
      observer.next();
      await new Promise(setImmediate);
    },
  };
}
test('all shared defaults match the portfolio template', () => {
  const { flags } = setup();
  // Snapshot of the owner contract, no dependency on files outside this repository.
  assert.deepEqual(JSON.parse(JSON.stringify(flags.getRemoteFlags())), {
    ff_accounts: true,
    ads_banner_enabled: true,
    ads_interstitial_enabled: true,
    interstitial_after_tasks: 3,
    interstitial_min_session: 2,
    interstitial_min_interval_s: 90,
    interstitial_daily_cap: 8,
    ads_rewarded_enabled: true,
    paywall_variant: 'a',
    paywall_default_plan: 'yearly',
    paywall_auto_after_tasks: 0,
    rating_prompt_after_tasks: 5,
    sale_label: '',
    sale_percent: 0,
    sale_ends: '',
    sale_product: 'yearly',
    paywall_auto_second_after_tasks: 0,
  });
});
test('untrusted numeric, boolean and enum values are clamped or defaulted', () => {
  const { flags } = setup();
  flags.setFlagOverrides({
    ads_interstitial_daily_cap: 99,
    ads_interstitial_min_interval_s: -1,
    ads_interstitial_after_tasks: 0,
    rating_prompt_after_tasks: 'NaN',
    ads_rewarded_enabled: 'false',
    ads_banner_enabled: 'nope',
    paywall_variant: 'c',
    paywall_default_plan: 'weekly',
  });
  const result = flags.getRemoteFlags();
  assert.equal(result.interstitial_daily_cap, 8);
  assert.equal(result.interstitial_min_interval_s, 60);
  assert.equal(result.interstitial_after_tasks, 0);
  assert.equal(result.rating_prompt_after_tasks, 5);
  assert.equal(result.ads_rewarded_enabled, false);
  assert.equal(result.ads_banner_enabled, true);
  assert.equal(result.paywall_variant, 'a');
  assert.equal(result.paywall_default_plan, 'yearly');
  for (const value of [Infinity, NaN, null, '', true, {}]) {
    flags.setFlagOverrides({ ads_interstitial_daily_cap: value });
    assert.equal(flags.getRemoteFlags().interstitial_daily_cap, 8);
  }
});
test('launch arguments take precedence over programmatic dev/test overrides', () => {
  const { flags } = setup({ settings: { 'rc.paywall_variant': 'b' } });
  flags.setFlagOverrides({ paywall_variant: 'a', ads_interstitial_daily_cap: 0 });
  assert.equal(flags.getRemoteFlags().paywall_variant, 'b');
  assert.equal(flags.getRemoteFlags().interstitial_daily_cap, 0);
});
test('cached config activates before background fetch; realtime activates and cleanup unsubscribes', async () => {
  const { flags, calls, update } = setup();
  const stop = await flags.initializeFlags();
  assert.deepEqual(calls, ['defaults', 0, 'activate', 'listen', 'fetch']);
  await update();
  assert.equal(flags.getRemoteFlags().interstitial_daily_cap, 2);
  stop();
  assert.equal(calls.at(-1), 'stop');
});
test('UI tests and absent Firebase configuration skip all remote operations', async () => {
  for (const options of [{ settings: { uitest: true } }, { apps: [] }]) {
    const { flags, calls } = setup(options);
    await flags.initializeFlags();
    assert.deepEqual(calls, []);
  }
});
test('run interstitial policy enforces first completed run, interval, remote kill switch and daily cap', () => {
  const { flags } = setup();
  const { useAdStore } = load(
    'src/state/adStore.ts',
    {
      '@lior-apps/app-kit': require('@lior-apps/app-kit'),
      '../config/flags': flags,
      zustand: require('zustand'),
      'zustand/middleware': require('zustand/middleware'),
      '@react-native-async-storage/async-storage': {
        default: { getItem: () => null, setItem() {} },
      },
    },
    { Date: { now: () => Date.UTC(2026, 11, 11, 12) } },
  );
  const state = useAdStore.getState();
  const policy = { ...state.policy, runs: 3, sessions: 2 };
  const show = (changes = {}) => {
    useAdStore.setState({ policy: { ...policy, ...changes } });
    return state.shouldShowInterstitial();
  };
  const now = Date.UTC(2026, 11, 11, 12);
  assert.equal(show({ runs: 0 }), false);
  assert.equal(show(), true);
  assert.equal(show({ sessions: 1 }), false);
  // Whole-second kit times: 89s ago is inside the 90s gap; 90s ago is eligible.
  assert.equal(show({ lastShown: now - 89_000 }), false);
  assert.equal(show({ lastShown: now - 90_000 }), true);
  assert.equal(show({ lastShown: now - 90000, shown: 8 }), false);
  assert.equal(show({ lastShown: now - 86400000, shown: 8 }), true);
  flags.setFlagOverrides({ ads_interstitial_after_tasks: 4 });
  assert.equal(show(), false);
  flags.setFlagOverrides({ ads_interstitial_enabled: false });
  assert.equal(show(), false);
});
test('shared analytics uses exact portfolio names and parameter shapes', async () => {
  const events = [];
  const a = load('src/analytics/analytics.ts', {
    './provider': {
      createFanout:
        () =>
        (method, ...args) =>
          events.push([method, ...args]),
    },
    './firebase': {},
    './debug': {},
    './identity': {},
  });
  a.trackTaskComplete();
  a.trackPaywallView('settings', 'b');
  a.trackRewardedUnlock('continue');
  a.trackShare('share_sheet', 'score');
  a.trackRatingPrompt();
  assert.equal(
    JSON.stringify(events),
    JSON.stringify([
      ['track', 'task_complete', { task: 'run' }],
      ['track', 'paywall_view', { source: 'settings', variant: 'b' }],
      ['track', 'rewarded_unlock', { feature: 'continue' }],
      ['track', 'share', { method: 'share_sheet', content_type: 'score' }],
      ['track', 'rating_prompt', {}],
    ]),
  );
});

test('Android intent flags override remote and programmatic values with the same validation', () => {
  const { flags } = setup({
    platform: 'android',
    androidExtras: { 'rc.paywall_variant': 'b', 'rc.ads_interstitial_daily_cap': '99' },
  });
  flags.setFlagOverrides({ paywall_variant: 'a' });
  assert.equal(flags.getRemoteFlags().paywall_variant, 'b');
  assert.equal(flags.getRemoteFlags().interstitial_daily_cap, 8);
});
test('Android uitest launch extra skips Firebase network operations', async () => {
  const { flags, calls } = setup({ platform: 'android', androidExtras: { uitest: true } });
  assert.equal(flags.isUITest(), true);
  await flags.initializeFlags();
  assert.deepEqual(calls, []);
});

test('score cards log one share only after the native sheet opens', async () => {
  const calls = [];
  const card = {
    share: async (...args) => {
      calls.push(args);
    },
  };
  const { shareScore } = load('src/game/shareScore.ts', {
    'react-native': { NativeModules: { EvadeScoreCard: card } },
    '../analytics': { trackShare: (...args) => calls.push(args) },
    '../utils/environment': { isNative: true },
  });
  await shareScore(127, 8);
  card.share = async () => {
    throw new Error('No activity');
  };
  await assert.rejects(shareScore(0, 0), /No activity/);
  assert.deepEqual(calls, [
    [127, 8],
    ['share_sheet', 'score_card'],
  ]);
});
