const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

test('buildInfo stamps Evade 1.0.0 with support email and copyright', () => {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/config/buildInfo.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    { exports, __DEV__: false },
  );
  assert.equal(exports.BUILD_INFO.appName, 'Evade');
  assert.equal(exports.BUILD_INFO.version, '1.0.0');
  assert.equal(exports.BUILD_INFO.supportEmail, 'evade@liorp.dev');
  assert.match(exports.BUILD_INFO.copyright, /© 202\d Lior Polak/);
  assert.match(exports.formatVersionLine(), /^Evade 1\.0\.0 \(\d+\) [0-9a-f]+ \d{4}-\d{2}-\d{2}$/);
});
