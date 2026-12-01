import http from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPetServer } from './server.mjs';

test('HTTP capability rejects missing/wrong tokens, foreign hosts/origins and symlink escape; legitimate media works', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pet-security-'));
  let server;
  try {
    await mkdir(join(root, 'assets/pic'), { recursive: true });
    await writeFile(join(root, 'assets/config.jsonc'), '{"pets":[{}]}');
    await mkdir(join(root, 'outside'));
    await writeFile(join(root, 'outside', 'image.png'), 'test-secret');
    await writeFile(join(root, 'assets/pic/ok.png'), 'test-media');
    await symlink(join(root, 'outside'), join(root, 'assets/pic/linked'), process.platform === 'win32' ? 'junction' : 'dir');
    const created = await createPetServer({ packageRoot: root, eventsDir: join(root, 'events') });
    server = created.server;
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const origin = `http://127.0.0.1:${server.address().port}`, base = origin + created.basePath;
    assert.match(created.basePath, /^\/[a-f0-9]{64}\/dsh-pet-7340$/);
    for (const path of ['/health', '/dsh-pet-7340/config', '/wrong/dsh-pet-7340/config']) assert.equal((await fetch(origin + path)).status, 403);
    const foreignHost = await new Promise((resolve, reject) => http.get(base + '/config', { headers: { Host: 'attacker.example' } }, res => { res.resume(); resolve(res.statusCode); }).on('error', reject));
    assert.equal(foreignHost, 403);
    assert.equal((await fetch(base + '/config', { headers: { Origin: 'https://attacker.example' } })).status, 403);
    assert.equal((await fetch(base + '/config', { headers: { Origin: 'null' } })).status, 200);
    assert.equal((await fetch(base + '/pic/linked/image.png')).status, 403);
    const media = await fetch(base + '/pic/ok.png', { headers: { Range: 'bytes=0-3' } });
    assert.equal(media.status, 206); assert.equal(await media.text(), 'test');
    assert.equal(media.headers.get('referrer-policy'), 'no-referrer');
  } finally {
    if (server) await new Promise(r => server.close(r));
    await rm(root, { recursive: true, force: true });
  }
});
