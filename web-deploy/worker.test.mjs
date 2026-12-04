import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from './worker.mjs';

test('Pages routes API requests without exposing server code or tokens as assets', async () => {
  const env = { ASSETS: { fetch: () => new Response('game asset') } };
  assert.equal(await (await worker.fetch(new Request('https://evade.test/'), env)).text(), 'game asset');
  const health = await worker.fetch(new Request('https://evade.test/health'), env);
  assert.equal((await health.json()).service, 'evade-purchases');
  for (const path of ['/verify-purchase', '/wallet', '/ack-purchase']) {
    const response = await worker.fetch(new Request(`https://evade.test${path}`), env);
    assert.notEqual(await response.text(), 'game asset', `${path} must reach the backend`);
  }
});
