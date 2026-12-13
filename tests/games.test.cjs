const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup({ platform = 'ios', env = {}, authenticated = true } = {}) {
  const calls = [];
  const exports = {};
  const imports = {
    '../analytics': { trackGameCenterSignIn() {}, trackLeaderboardOpened() {} },
    '@tubinex/expo-game-services': {
      gameServices: {
        authentication: {
          getState: async () => ({
            status: authenticated ? 'authenticated' : 'unauthenticated',
            player: { displayName: 'Evade Player' },
          }),
          signIn: async () => {
            if (platform === 'ios') throw new Error('GameKit authentication must not be restarted');
            calls.push('sign-in');
            return {
              status: authenticated ? 'authenticated' : 'unauthenticated',
              player: { displayName: 'Evade Player' },
            };
          },
        },
        leaderboards: {
          submitScore: async (...args) => calls.push(args),
          showUI: async () => calls.push('show'),
        },
      },
    },
    'react-native': { Platform: { OS: platform } },
    '../utils/environment': { isNative: platform !== 'web' },
  };
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/services/gameServices.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    {
      exports,
      require: (name) => (name === '../utils/diagnostics' ? { warn() {} } : imports[name]),
      process: { env },
      console,
    },
  );
  return { service: exports, calls };
}

test('configured signed-in player submits a valid score and opens the native board', async () => {
  const { service, calls } = setup({
    env: { EXPO_PUBLIC_GAME_CENTER_LEADERBOARD_ID: 'evade.scores' },
  });
  assert.equal(await service.signInToGames(), 'Evade Player');
  await service.submitGameScore(42);
  assert.equal(calls[0][0], 'evade.scores');
  assert.equal(calls[0][1], 42);
  assert.equal(await service.showLeaderboard(), true);
});

test('missing config, unsigned players and invalid scores never submit', async () => {
  for (const options of [
    {},
    { platform: 'web' },
    { platform: 'android', env: { EXPO_PUBLIC_PLAY_GAMES_LEADERBOARD_ID: 'board' } },
    { authenticated: false, env: { EXPO_PUBLIC_GAME_CENTER_LEADERBOARD_ID: 'board' } },
  ]) {
    const { service, calls } = setup(options);
    await service.submitGameScore(42);
    assert.equal(calls.length, 0);
  }
  const { service, calls } = setup({ env: { EXPO_PUBLIC_GAME_CENTER_LEADERBOARD_ID: 'board' } });
  for (const score of [-1, NaN, Infinity, 1.2]) await service.submitGameScore(score);
  assert.equal(calls.length, 0);
});

test('signed-out players cannot open a leaderboard', async () => {
  const { service, calls } = setup({
    authenticated: false,
    env: { EXPO_PUBLIC_GAME_CENTER_LEADERBOARD_ID: 'com.liorpolak.evade.highscore' },
  });
  assert.equal(await service.showLeaderboard(), false);
  assert.equal(calls.length, 0);
});

test('online controls require a configured leaderboard on each platform', () => {
  assert.equal(setup().service.gameServicesAvailable(), false);
  assert.equal(
    setup({
      platform: 'android',
      env: { EXPO_PUBLIC_PLAY_GAMES_APP_ID: 'app' },
    }).service.gameServicesAvailable(),
    false,
  );
  assert.equal(
    setup({
      env: { EXPO_PUBLIC_GAME_CENTER_LEADERBOARD_ID: 'com.liorpolak.evade.highscore' },
    }).service.gameServicesAvailable(),
    true,
  );
});

test('Android keeps its interactive sign-in when Play Games is configured', async () => {
  const { service, calls } = setup({
    platform: 'android',
    env: { EXPO_PUBLIC_PLAY_GAMES_APP_ID: 'app', EXPO_PUBLIC_PLAY_GAMES_LEADERBOARD_ID: 'board' },
  });
  assert.equal(await service.signInToGames(), 'Evade Player');
  assert.equal(calls[0], 'sign-in');
});

test('Game Center constructs its view controllers on the main queue', () => {
  const moduleSource = readFileSync(
    'node_modules/@tubinex/expo-game-services/ios/ExpoGameServicesModule.swift',
    'utf8',
  );
  for (const name of ['showLeaderboards', 'showAchievements']) {
    const entry = moduleSource.split(`AsyncFunction("${name}")`)[1]?.split('AsyncFunction(')[0];
    assert.match(entry, /}\s*\.runOnQueue\(\.main\)/);
  }
});
