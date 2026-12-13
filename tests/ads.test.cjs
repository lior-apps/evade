const { setImmediate: tick } = require('node:timers/promises');
const { adapter } = require('./fixtures/adapter.cjs');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function sdkImports(imports, sdk) {
  imports['../utils/diagnostics'] = { warn() {} };
  const peer = (name) => (name.startsWith('react-native-google-mobile-ads/') ? sdk : imports[name]);
  imports['@lior-apps/app-kit/react-native'] = adapter('react-native', peer);
  return peer;
}
function runManager(exports, imports, sdk) {
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/ads/adManager.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    {
      __DEV__: true,
      exports,
      require: sdkImports(imports, sdk),
      console,
    },
  );
}
function setup({
  canRequestAds = true,
  consentError = false,
  consentWait,
  attWait,
  uiTest = false,
  flags = { ads_interstitial_enabled: true, ads_rewarded_enabled: true },
} = {}) {
  const calls = [];
  const listeners = new Map();
  const ad = {
    addAdEventListener(event, fn) {
      const callbacks = listeners.get(event) ?? new Set();
      callbacks.add(fn);
      listeners.set(event, callbacks);
      return () => callbacks.delete(fn);
    },
    load() {
      calls.push('load');
    },
    async show() {},
  };
  const emit = (event) => {
    for (const fn of [...(listeners.get(event) ?? [])]) fn();
  };
  const sdk = {
    AdsConsent: {
      gatherConsent: async () => {
        calls.push('consent');
        await consentWait;
        if (consentError) throw new Error('Consent unavailable');
        return { canRequestAds };
      },
    },
    default: () => ({
      initialize: async () => {
        calls.push('initialize');
      },
    }),
    InterstitialAd: { createForAdRequest: () => ad },
    RewardedAd: { createForAdRequest: () => ad },
    AdEventType: { LOADED: 'loaded', CLOSED: 'closed', ERROR: 'error', OPENED: 'opened' },
    RewardedAdEventType: { LOADED: 'loaded', EARNED_REWARD: 'earned' },
  };
  const exports = {};
  const imports = {
    'react-native': { Platform: { OS: 'ios' } },
    'expo-tracking-transparency': {
      requestTrackingPermissionsAsync: async () => {
        calls.push('att');
        await attWait;
      },
    },
    '../config/flags': { isUITest: () => uiTest, getRemoteFlags: () => flags },
    '../analytics': {
      trackRewardedUnlock() {},
      trackAdCompleted() {},
      trackAdFailed() {},
      trackAdShown() {},
      trackAdRequested() {},
    },
    '../state/featureFlagStore': { getFlags: () => ({ adsEnabled: true }) },
    '../utils/environment': { isWeb: false, isExpoGo: false },
    './constants': { AD_UNIT_IDS: { interstitial: 'test', rewarded: 'test' } },
  };
  runManager(exports, imports, sdk);
  return { manager: exports.adManager, calls, emit };
}

test('rewarded ad applies its one reward only after successful close', async () => {
  const { manager, calls, emit } = setup();
  await manager.initialize();
  assert.equal(calls[0], 'consent');
  assert.equal(calls[1], 'att');
  assert.equal(calls[2], 'initialize');
  await tick();
  emit('loaded');
  await tick();
  let rewards = 0;
  let settled = false;
  const shown = manager
    .showRewarded(() => rewards++)
    .then((result) => {
      settled = true;
      return result;
    });
  await new Promise(setImmediate);
  assert.equal(settled, false);
  emit('earned');
  emit('earned');
  assert.equal(rewards, 0);
  assert.equal(settled, false);
  emit('closed');
  assert.equal(await shown, true);
  assert.equal(rewards, 1);
  emit('closed');
  assert.equal(rewards, 1);
});

test('denied consent prevents SDK initialization and every ad load', async () => {
  const { manager, calls } = setup({ canRequestAds: false });
  await manager.initialize();
  assert.deepEqual(calls, ['consent']);
  assert.equal(manager.isRewardedReady(), false);
  assert.equal(manager.isInterstitialReady(), false);
});

test('consent failure prevents SDK initialization and every ad load', async () => {
  const { manager, calls } = setup({ consentError: true });
  await assert.rejects(manager.initialize(), /Consent unavailable/);
  assert.deepEqual(calls, ['consent']);
});

test('closing without earning or failing after earning never applies a reward', async () => {
  for (const outcome of ['closed', 'error']) {
    const { manager, emit } = setup();
    await manager.initialize();
    await tick();
    emit('loaded');
    await tick();
    let rewards = 0;
    const shown = manager.showRewarded(() => rewards++);
    await tick();
    if (outcome === 'error') emit('earned');
    emit(outcome);
    assert.equal(await shown, false);
    assert.equal(rewards, 0);
  }
});

test('remove-ads ownership prevents initialization and stops loaded ads', async () => {
  const owned = setup();
  owned.manager.setAdsRemoved(true);
  await owned.manager.initialize();
  assert.deepEqual(owned.calls, []);

  const active = setup();
  await active.manager.initialize();
  await tick();
  active.emit('loaded');
  await tick();
  active.manager.setAdsRemoved(true);
  const previous = [...active.calls];
  active.emit('closed');
  assert.deepEqual(active.calls, previous);
  assert.equal(active.manager.isInterstitialReady(), false);
  assert.equal(active.manager.isRewardedReady(), false);
  assert.equal(await active.manager.showInterstitial(), false);
  assert.equal(await active.manager.showRewarded(() => assert.fail('Unexpected reward')), false);
});

test('ownership or disposal during consent prevents later SDK initialization', async () => {
  for (const stop of ['purchase', 'dispose']) {
    let finishConsent;
    const consentWait = new Promise((resolve) => {
      finishConsent = resolve;
    });
    const { manager, calls } = setup({ consentWait });
    const initialized = manager.initialize();
    await tick();
    if (stop === 'purchase') manager.setAdsRemoved(true);
    else manager.destroy();
    finishConsent();
    await initialized;
    assert.deepEqual(calls, ['consent']);
  }
});

test('interstitial counts only actual presentation once, blocks concurrent ads and waits for close', async () => {
  const { manager, emit } = setup();
  await manager.initialize();
  await tick();
  emit('loaded');
  await tick();
  let impressions = 0;
  let settled = false;
  const shown = manager
    .showInterstitial('game_over', () => impressions++)
    .then((ok) => {
      settled = true;
      return ok;
    });
  assert.equal(impressions, 0);
  assert.equal(await manager.showInterstitial('game_over'), false);
  assert.equal(await manager.showRewarded(() => assert.fail()), false);
  await tick();
  emit('opened');
  emit('opened');
  assert.equal(impressions, 1);
  assert.equal(settled, false);
  emit('closed');
  assert.equal(await shown, true);
});

test('interstitial rejects placements outside finished-run breaks', async () => {
  const { manager, emit } = setup();
  await manager.initialize();
  await tick();
  emit('loaded');
  await tick();
  assert.equal(await manager.showInterstitial('continue'), false);
});

test('real-time flag kill switches prevent presenting already preloaded ads', async () => {
  const flags = { ads_interstitial_enabled: true, ads_rewarded_enabled: true };
  const { manager, emit } = setup({ flags });
  await manager.initialize();
  await tick();
  emit('loaded');
  await tick();
  flags.ads_interstitial_enabled = false;
  flags.ads_rewarded_enabled = false;
  assert.equal(await manager.showInterstitial(), false);
  assert.equal(await manager.showRewarded(() => assert.fail()), false);
  assert.equal(manager.isRewardedReady(), false);
});

test('UI test mode skips consent, ATT and all SDK activity', async () => {
  const { manager, calls } = setup({ uiTest: true });
  await manager.initialize();
  assert.deepEqual(calls, []);
});

test('disposal during ATT prevents SDK start and preloads', async () => {
  let complete;
  const attWait = new Promise((resolve) => {
    complete = resolve;
  });
  const { manager, calls } = setup({ attWait });
  const initialized = manager.initialize();
  await new Promise(setImmediate);
  manager.destroy();
  complete();
  await initialized;
  assert.deepEqual(calls, ['consent', 'att']);
});
