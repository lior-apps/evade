const assert = require('node:assert/strict');
const { test } = require('node:test');
const { setup } = require('./fixtures/commerce.cjs');
async function progress(saved) {
  const s = setup(saved);
  const p = s.load('src/account/progress.ts');
  const scores = s.load('src/state/highscoreStore.ts').useHighscoreStore;
  const settings = s.load('src/state/settingsStore.ts').useSettingsStore;
  const stop = await p.startProgressTracking();
  return { ...s, ...p, scores, settings, stop };
}
test('adding a score never edits retained old scores or resurrects a remote deletion', async () => {
  const a = await progress();
  a.scores.getState().addScore(10);
  await a.flushCommerce();
  const original = a.useCommerceStore.getState().records.find((r) => r.id.startsWith('score:'));
  assert.ok(original);
  const b = await progress(a.saved);
  a.applyProgress([
    ...a.useCommerceStore.getState().records.filter((r) => r.id !== original.id),
    { ...original, deleted: true, payload: '', updated_at_ms: original.updated_at_ms + 1 },
  ]);
  b.scores.getState().addScore(20);
  const retained = b.useCommerceStore.getState().records.find((r) => r.id === original.id);
  assert.equal(retained.updated_at_ms, original.updated_at_ms);
  a.useCommerceStore.getState().mergeRecords(b.useCommerceStore.getState().records);
  a.applyProgress(a.useCommerceStore.getState().records);
  assert.deepEqual(
    Array.from(a.scores.getState().scores, (s) => s.score),
    [20],
  );
  a.stop();
  b.stop();
});
test('a deleted setting returns to its default without clearing other progress', async () => {
  const s = await progress();
  s.settings.getState().setMusicEnabled(false);
  const records = s.useCommerceStore.getState().records;
  const setting = records.find((r) => r.id === 'setting:musicEnabled');
  assert.ok(setting);
  s.applyProgress([
    ...records.filter((r) => r.id !== setting.id),
    { ...setting, deleted: true, payload: '', updated_at_ms: setting.updated_at_ms + 1 },
  ]);
  assert.equal(s.settings.getState().musicEnabled, true);
  assert.equal(s.useCommerceStore.getState().balance, 0);
  s.stop();
});

test('fresh device defaults do not overwrite existing account preferences', async () => {
  const s = await progress();
  const records = s.useCommerceStore.getState().records;
  const music = records.find((r) => r.id === 'setting:musicEnabled');
  assert.equal(music.updated_at_ms, 0);
  s.applyProgress([
    ...records.filter((r) => r.id !== music.id),
    { ...music, updated_at_ms: 50, payload: 'false' },
  ]);
  assert.equal(s.settings.getState().musicEnabled, false);
  s.stop();
});
