const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

test('buildInfo stamps the configured Evade release with support email and copyright', () => {
  const { version, ios } = require('../app.json').expo;
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/config/buildInfo.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    { exports, __DEV__: false },
  );
  assert.equal(exports.BUILD_INFO.appName, 'Evade');
  assert.equal(exports.BUILD_INFO.version, version);
  assert.equal(exports.BUILD_INFO.buildNumber, ios.buildNumber);
  assert.equal(exports.BUILD_INFO.supportEmail, 'evade@liorp.dev');
  assert.match(exports.BUILD_INFO.copyright, /© 202\d Lior Polak/);
  const { gitCommit, buildDate } = exports.BUILD_INFO;
  assert.match(gitCommit, /^[0-9a-f]+$/);
  assert.match(buildDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(
    exports.formatVersionLine(),
    `Evade ${version} (${ios.buildNumber}) ${gitCommit} ${buildDate}`,
  );
});
