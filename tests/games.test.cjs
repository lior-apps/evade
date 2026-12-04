const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup({ platform = 'ios', env = {}, authenticated = true } = {}) {
  const calls = [];
  const exports = {};
  const imports = {
    '@tubinex/expo-game-services': { gameServices: {
      authentication: {
        getState: async () => ({ status: authenticated ? 'authenticated' : 'unauthenticated' }),
        signIn: async () => ({ status: authenticated ? 'authenticated' : 'unauthenticated', player: { displayName: 'Evade Player' } }),
      },
      leaderboards: { submitScore: async (...args) => calls.push(args), showUI: async () => calls.push('show') },
    } },
    'react-native': { Platform: { OS: platform } },
    '../utils/environment': { isNative: platform !== 'web' },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync('src/services/gameServices.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports, require: (name) => imports[name], process: { env }, console });
  return { service: exports, calls };
}

test('configured signed-in player submits a valid score and opens the native board', async () => {
  const { service, calls } = setup({ env: { EXPO_PUBLIC_GAME_CENTER_LEADERBOARD_ID: 'evade.scores' } });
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
