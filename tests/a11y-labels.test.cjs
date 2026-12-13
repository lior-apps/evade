const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.join(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

test('GlassButton always exposes an accessibilityRole button', () => {
  const src = read('src/ui/GlassButton.tsx');
  assert.match(src, /accessibilityRole="button"/);
  assert.match(src, /accessibilityLabel=\{accessibilityLabel \?\? title\}/);
  assert.match(src, /minHeight: Platform\.OS === 'android' \? 48 : 44/);
});

test('Settings rows mark external links and hide decorative icons', () => {
  const src = read('src/ui/SettingsRow.tsx');
  assert.match(src, /link\?: LinkKind/);
  assert.match(src, /arrow-up-right-box-outline/);
  assert.match(src, /chevron-forward/);
  assert.match(src, /accessibilityRole=\{link === 'external' \? 'link' : 'button'\}/);
  assert.match(src, /importantForAccessibility="no-hide-descendants"/);
});

test('HelpButton labels include the topic', () => {
  const src = read('src/ui/HelpButton.tsx');
  assert.match(src, /accessibilityLabel=\{`\$\{t\('common\.help'\)\}: \$\{topic\}`\}/);
  assert.match(src, /minHeight: 44/);
});

test('animated backgrounds honor reduce motion and stay hidden from a11y', () => {
  const synth = read('src/ui/SynthwaveBackground.tsx');
  const stars = read('src/ui/StarField.tsx');
  const boom = read('src/entity/Explosion.tsx');
  const helper = read('src/a11y/reduceMotion.ts');
  assert.match(helper, /export function useReduceMotion/);
  assert.match(helper, /announceForAccessibility/);
  assert.match(synth, /useReduceMotion/);
  assert.match(synth, /\{\.\.\.decorative\}/);
  assert.match(stars, /useReducedMotion/);
  assert.match(stars, /\{\.\.\.decorative\}/);
  assert.match(boom, /useReducedMotion/);
  assert.match(boom, /\{\.\.\.decorative\}/);
});

test('sentence-case link labels live in the shared string table', () => {
  const en = read('src/i18n/locales/en.ts');
  assert.match(en, /termsOfUse: 'Terms of use'/);
  assert.match(en, /privacyPolicy: 'Privacy policy'/);
  assert.match(en, /helpAndSupport: 'Help and support'/);
  assert.match(en, /removeAds: 'Remove ads'/);
  assert.match(en, /seePro: 'See Pro'/);
  assert.doesNotMatch(en, /with ads/i);
  assert.match(en, /restorePurchases: 'Restore purchases'/);
  assert.match(en, /backgroundMusic: 'Background music'/);
  assert.match(en, /handedness: 'Handedness'/);
});
