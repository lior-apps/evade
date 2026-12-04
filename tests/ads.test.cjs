const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function setup({ canRequestAds = true, consentError = false, consentWait } = {}) {
  const calls = [];
  const listeners = new Map();
  const ad = {
    addAdEventListener(event, fn) {
      const callbacks = listeners.get(event) ?? new Set();
      callbacks.add(fn); listeners.set(event, callbacks);
      return () => callbacks.delete(fn);
    },
    load() { calls.push('load'); }, async show() {},
  };
  const emit = (event) => [...(listeners.get(event) ?? [])].forEach((fn) => fn());
  const sdk = {
    AdsConsent: { gatherConsent: async () => { calls.push('consent'); await consentWait; if (consentError) throw new Error('Consent unavailable'); return { canRequestAds }; } },
    default: () => ({ initialize: async () => { calls.push('initialize'); } }),
    InterstitialAd: { createForAdRequest: () => ad },
    RewardedAd: { createForAdRequest: () => ad },
    AdEventType: { LOADED: 'loaded', CLOSED: 'closed', ERROR: 'error' },
    RewardedAdEventType: { LOADED: 'loaded', EARNED_REWARD: 'earned' },
  };
  const exports = {};
  const imports = {
    '../analytics': { trackAdCompleted() {}, trackAdFailed() {}, trackAdShown() {} },
    '../utils/environment': { isWeb: false, isExpoGo: false },
    './constants': { AD_UNIT_IDS: { interstitial: 'test', rewarded: 'test' } },
    'react-native-google-mobile-ads': sdk,
  };
  vm.runInNewContext(ts.transpileModule(readFileSync('src/ads/adManager.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports, require: (name) => imports[name], console });
  return { manager: exports.adManager, calls, emit };
}

test('rewarded ad applies its one reward only after successful close', async () => {
  const { manager, calls, emit } = setup();
  await manager.initialize();
  assert.equal(calls[0], 'consent');
  assert.equal(calls[1], 'initialize');
  emit('loaded');
  let rewards = 0;
  let settled = false;
  const shown = manager.showRewarded(() => rewards++).then((result) => { settled = true; return result; });
  await new Promise(setImmediate);
  assert.equal(settled, false);
  emit('earned'); emit('earned');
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
    emit('loaded');
    let rewards = 0;
    const shown = manager.showRewarded(() => rewards++);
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
  active.emit('loaded');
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
    const consentWait = new Promise((resolve) => { finishConsent = resolve; });
    const { manager, calls } = setup({ consentWait });
    const initialized = manager.initialize();
    if (stop === 'purchase') manager.setAdsRemoved(true);
    else manager.destroy();
    finishConsent();
    await initialized;
    assert.deepEqual(calls, ['consent']);
  }
});
