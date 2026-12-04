const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

test('web menu does not subscribe to device-only parallax sensors', () => {
  let subscriptions = 0;
  const exports = {};
  const imports = {
    react: { useEffect(fn) { fn(); }, useRef(value) { return { current: value }; } },
    'react-native': { Platform: { OS: 'web' } },
    'expo-sensors': { Accelerometer: { setUpdateInterval() {}, addListener() { subscriptions++; return { remove() {} }; } } },
    'react-native-reanimated': { useSharedValue: (value) => ({ value }), withSpring: (value) => value, cancelAnimation() {} },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync('src/hooks/useParallax.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports, require: (name) => imports[name] });
  const values = exports.useParallax();
  assert.equal(subscriptions, 0);
  assert.equal(values.x.value, 0);
  assert.equal(values.y.value, 0);
});
