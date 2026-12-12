const assert = require('node:assert/strict');
const { test } = require('node:test');
const { setup } = require('./fixtures/commerce.cjs');

const { palettes, resolveScheme } = setup().load('src/const/colors.ts');

test('appearance defaults to Dark and restores the choice independently of system changes', async () => {
  const first = setup();
  const store = first.load('src/state/settingsStore.ts').useSettingsStore;
  await store.persist.rehydrate();
  assert.equal(store.getState().appearance, 'dark');
  for (const mode of ['light', 'system', 'dark']) {
    store.getState().setAppearance(mode);
    await new Promise(setImmediate);
    const restored = setup(first.saved).load('src/state/settingsStore.ts').useSettingsStore;
    await restored.persist.rehydrate();
    const choice = restored.getState().appearance;
    assert.equal(choice, mode);
    for (const os of ['dark', 'light']) {
      assert.equal(resolveScheme(choice, os), mode === 'system' ? os : mode);
    }
  }
});

function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((pair) => {
      const c = Number.parseInt(pair, 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test('both palettes keep text contrast at 4.5 to 1 or higher', () => {
  for (const colors of Object.values(palettes)) {
    assert.ok((luminance(colors.action) + 0.05) / (luminance(colors.onAction) + 0.05) >= 4.5);
    for (const bg of [colors.backgroundDeep, colors.backgroundPanel]) {
      for (const role of ['textPrimary', 'textMuted', 'accent', 'danger', 'success']) {
        const a = luminance(bg);
        const b = luminance(colors[role]);
        assert.ok((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5, `${role} on ${bg}`);
      }
    }
  }
});
