import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { PetState } from './state.mjs';
import { createPetServer } from './server.mjs';
test('concurrent work survives another session finishing; waiting takes priority; terminal state expires', () => {
  const s = new PetState(), now = 100000;
  s.accept({ session: 'a', event: 'PreToolUse', at: now }, now);
  s.accept({ session: 'b', event: 'Stop', at: now }, now);
  assert.equal(s.snapshot(now).state, 'working');
  s.accept({ session: 'b', event: 'PermissionRequest', at: now + 1 }, now + 1);
  assert.equal(s.snapshot(now + 1).state, 'waiting');
  s.accept({ session: 'b', event: 'Interrupt', at: now + 2 }, now + 2);
  assert.equal(s.snapshot(now + 2).state, 'working');
  s.accept({ session: 'a', event: 'Stop', at: now + 3 }, now + 3);
  assert.equal(s.snapshot(now + 3).state, 'success');
  assert.equal(s.snapshot(now + 10004).state, null);
});
test('unknown, stale and out-of-order events do not corrupt state', () => {
  const s = new PetState();
  assert.equal(s.accept({ session: 'a', event: 'bogus', at: 10 }, 10), false);
  s.accept({ session: 'a', event: 'Stop', at: 20 }, 20);
  assert.equal(s.accept({ session: 'a', event: 'PreToolUse', at: 10 }, 20), false);
  assert.equal(s.snapshot(20).state, 'success');
  const revision = s.snapshot(20).ts;
  assert.equal(s.snapshot(21).ts, revision);
  assert.equal(s.accept({ session: 'a', event: 'PreToolUse', at: 0 }, 2000000), false);
});
test('real hook -> file -> HTTP state, static range serving and traversal protection', async () => {
  const directory = await mkdtemp(resolve(tmpdir(), 'codex-pet-test-'));
  const packageRoot = fileURLToPath(new URL('../dsh-pet/dsh-pet/', import.meta.url));
  const hook = fileURLToPath(new URL('./hook.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [hook], { input: JSON.stringify({ hook_event_name: 'PreToolUse', session_id: 'test', prompt: 'PRIVATE_TEXT', tool_input: { secret: 'PRIVATE_SECRET' } }), env: { ...process.env, CODEX_PET_EVENTS_DIR: directory }, encoding: 'utf8' });
  assert.equal(result.status, 0); assert.equal(result.stdout, '');
  const { readdir } = await import('node:fs/promises');
  const stored = await readFile(resolve(directory, (await readdir(directory))[0]), 'utf8');
  assert.ok(!stored.includes('PRIVATE'));
  const { server, basePath } = await createPetServer({ packageRoot, eventsDir: directory });
  try {
    await new Promise((r, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', r); });
    const base = `http://127.0.0.1:${server.address().port}${basePath}`;
    assert.equal((await (await fetch(base + '/health')).json()).state, 'working');
    const receipt = await (await fetch(base + '/diagnostics')).json();
    assert.ok(Number.isFinite(receipt.receivedAt));
    assert.deepEqual(Object.keys(receipt), ['receivedAt']);
    const conf = await (await fetch(base + '/config')).json();
    assert.equal(conf.main.pets[0].balanceEnabled, false);
    const files = await readdir(resolve(packageRoot, 'assets/webm'));
    const media = await fetch(base + '/thumb/main/' + encodeURIComponent(files.find(x => x.endsWith('.webm'))), { headers: { Range: 'bytes=0-15' } });
    assert.equal(media.status, 206); assert.equal((await media.arrayBuffer()).byteLength, 16);
    assert.equal((await fetch(base + '/pic/..%2f..%2fpackage.json')).status, 403);
    assert.equal((await fetch(base + '/health', { method: 'POST' })).status, 405);
    assert.equal((await fetch(base + '/%zz')).status, 400);
    // New hooks must arrive promptly through the watcher, before the 5s fallback.
    const event = { session: 'test', event: 'Stop', at: Date.now() + 1 };
    await writeFile(resolve(directory, 'new-event.json'), JSON.stringify(event));
    const deadline = Date.now() + 2500;
    let updated;
    do {
      updated = (await (await fetch(base + '/health')).json()).state;
      if (updated === 'success') break;
      await new Promise(resolve => setTimeout(resolve, 30));
    } while (Date.now() < deadline);
    assert.equal(updated, 'success', 'watcher delivers events before fallback poll');
    await writeFile(resolve(directory, 'bad.json'), 'broken');
  } finally { await new Promise(r => server.close(r)); await rm(directory, { recursive: true, force: true }); }
});
