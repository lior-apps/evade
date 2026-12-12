const assert = require('node:assert/strict');
const { test } = require('node:test');
const babel = require('@babel/core');

test('touch worklets capture shared positions without freezing the engine refs in development', () => {
  const { code } = babel.transformFileSync('src/screen/Play.tsx', { envName: 'test' });
  const closures = [...code.matchAll(/__closure\s*=\s*\{([^}]*)\}/g)].map((match) => match[1]);
  assert.equal(closures.length, 3);
  assert.match(closures.join(','), /playerX:/);
  assert.match(closures.join(','), /playerY:/);
  assert.doesNotMatch(closures.join(','), /gamePresentationState/);
});
