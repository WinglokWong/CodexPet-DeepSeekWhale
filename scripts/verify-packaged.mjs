import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { productName } from './stage-app.mjs';
const app = resolve(process.argv[2]);
const windows = process.platform === 'win32';
const exe = windows ? join(app, productName + '.exe') : join(app, 'Contents/MacOS', productName);
const source = join(app, windows ? 'resources/app' : 'Contents/Resources/app');
const home = mkdtempSync(join(tmpdir(), 'codex-pet-hooks-check-'));
try {
  const system = windows && join(process.env.SystemRoot, 'System32');
  const shellEnv = windows
    ? { SystemRoot: process.env.SystemRoot, PATH: [system, join(system, 'WindowsPowerShell/v1.0')].join(';'), TEMP: home, TMP: home }
    : { PATH: '/usr/bin:/bin' };
  const env = { ...shellEnv, ELECTRON_RUN_AS_NODE: '1', CODEX_PET_BUNDLED_HOOK: '1',
    CODEX_HOME: join(home, 'codex'), CODEX_PET_EVENTS_DIR: join(home, 'events') };
  execFileSync(exe, [join(source, 'codex-pet/install-hooks.mjs')], { env });
  const hooks = JSON.parse(readFileSync(join(home, 'codex/hooks.json'), 'utf8')).hooks;
  const command = hooks.PermissionRequest[0].hooks[0].command;
  const input = JSON.stringify({ hook_event_name: 'PermissionRequest', session_id: 'packaged-check' });
  if (windows) {
    execFileSync(join(system, 'cmd.exe'), ['/d', '/s', '/c', '"' + command + '"'], {
      windowsVerbatimArguments: true, env: shellEnv, input, timeout: 15000,
    });
  } else {
    execFileSync('/bin/sh', ['-c', command], { env: shellEnv, input, timeout: 15000 });
  }
  const files = readdirSync(join(home, 'events'));
  assert.equal(files.length, 1);
  assert.equal(JSON.parse(readFileSync(join(home, 'events', files[0]), 'utf8')).event, 'PermissionRequest');
  execFileSync(exe, [join(source, 'codex-pet/install-hooks.mjs')], { env });
  const again = JSON.parse(readFileSync(join(home, 'codex/hooks.json'), 'utf8')).hooks;
  assert.equal(again.PermissionRequest.length, 1);
  console.log('PASS: bundled runtime installs and executes hooks without external Node; repeat install is idempotent');
} finally { rmSync(home, { recursive: true, force: true }); }
