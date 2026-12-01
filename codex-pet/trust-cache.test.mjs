import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { createTrustCache } = createRequire(import.meta.url)('./trust-cache.cjs');
const turn = () => new Promise(resolve => setImmediate(resolve));
test('menu reads never wait for RPC; concurrent requests coalesce and reuse fresh trust', async () => {
  let finish, calls = 0, time = 0;
  const cache = createTrustCache({ fingerprint: async () => 'v1', now: () => time, query: () => { calls++; return new Promise(r => { finish = r; }); } });
  assert.deepEqual(await Promise.all(Array.from({length:20}, () => cache.get())), Array(20).fill(false));
  assert.equal(calls, 1);
  finish(true); await turn();
  assert.equal(await cache.get(), true); assert.equal(calls, 1);
  time = 10001;
  assert.equal(await cache.get(), false); await turn(); assert.equal(calls, 2);
  finish(true); await turn();
});
test('changed configuration invalidates cached trust and rejects stale in-flight results', async () => {
  let version = 'a', finish;
  const cache = createTrustCache({ fingerprint: async () => version, query: () => new Promise(r => { finish = r; }) });
  await cache.get(); await turn(); version = 'b';
  finish(true); await turn();
  assert.equal(await cache.get(), false); await turn(); finish(true); await turn();
  assert.equal(await cache.get(), true);
  version = 'c'; assert.equal(await cache.get(), false);
  await turn(); finish(false); await turn();
  assert.equal(await cache.get(), false);
});
test('query failure remains visible and uses a retry delay', async () => {
  let time = 0, calls = 0;
  const cache = createTrustCache({ fingerprint: async () => 'v1', now: () => time, query: async () => { calls++; throw new Error('unavailable'); } });
  assert.equal(await cache.get(), false); await turn();
  assert.equal(await cache.get(), false); assert.equal(calls, 1);
  time = 2001; assert.equal(await cache.get(), false); await turn(); assert.equal(calls, 2);
});
