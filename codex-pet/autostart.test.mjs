import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { createAutostart } = createRequire(import.meta.url)('./autostart.cjs');

test('login startup plist uses exact paths, is idempotent, and can be disabled', () => {
  const home = mkdtempSync(join(tmpdir(), 'pet-autostart-'));
  try {
    const root = join(home, 'pet & space');
    mkdirSync(join(root, 'codex-pet'), { recursive: true });
    writeFileSync(join(root, 'codex-pet/start.mjs'), '');
    const agent = createAutostart({ root, node: process.execPath, electron: process.execPath, home, platform: 'darwin' });
    assert.equal(agent.enabled(), false);
    agent.setEnabled(true);
    const first = readFileSync(agent.file, 'utf8');
    agent.setEnabled(true);
    assert.equal(readFileSync(agent.file, 'utf8'), first);
    assert.equal(agent.enabled(), true);
    if (process.platform === 'darwin') {
      const plist = JSON.parse(execFileSync('/usr/bin/plutil', ['-convert', 'json', '-o', '-', agent.file], { encoding: 'utf8' }));
      assert.deepEqual(plist.ProgramArguments, [process.execPath, join(root, 'codex-pet/start.mjs')]);
      assert.equal(plist.WorkingDirectory, root);
      assert.equal(plist.RunAtLoad, true);
      assert.equal(plist.KeepAlive, undefined);
      assert.equal(plist.EnvironmentVariables.CODEX_PET_ELECTRON_PATH, process.execPath);
    }
    agent.setEnabled(false);
    agent.setEnabled(false);
    assert.equal(existsSync(agent.file), false);
    assert.equal(agent.enabled(), false);
    const invalid = createAutostart({ root, node: '/missing/node', electron: process.execPath, home, platform: 'darwin' });
    assert.throws(() => invalid.setEnabled(true), /启动文件不存在/);
    assert.equal(invalid.enabled(), false);
  } finally { rmSync(home, { recursive: true, force: true }); }
});

test('packaged login startup launches the app without external Node or project launcher', () => {
  const home = mkdtempSync(join(tmpdir(), 'pet-app-login-'));
  try {
    const dataDir = join(home, 'Library/Application Support/Codex Pet');
    const agent = createAutostart({ root: '/not/a/project', node: '/missing/node', electron: process.execPath, home, dataDir, platform: 'darwin', packaged: true });
    agent.setEnabled(true);
    if (process.platform === 'darwin') {
      const plist = JSON.parse(execFileSync('/usr/bin/plutil', ['-convert', 'json', '-o', '-', agent.file], { encoding: 'utf8' }));
      assert.deepEqual(plist.ProgramArguments, [process.execPath]);
      assert.equal(plist.WorkingDirectory, home);
      assert.equal(plist.StandardOutPath, join(dataDir, 'autostart.log'));
    }
    agent.setEnabled(false);
    assert.equal(agent.enabled(), false);
  } finally { rmSync(home, { recursive: true, force: true }); }
});

for (const packaged of [true, false]) {
  test(`Windows ${packaged ? 'packaged' : 'source'} login uses the exact executable and respects Startup Apps settings`, () => {
    const root = join(tmpdir(), '桌宠 source');
    const electron = String.raw`C:\Programs\桌宠 Portable\DSWhale.exe`;
    const node = String.raw`C:\Program Files\nodejs\node.exe`;
    const target = packaged ? electron : node;
    const args = packaged ? [] : [join(root, 'codex-pet', 'start.mjs'), electron];
    const name = packaged ? 'DSWhale' : 'DSWhale (Source)';
    let items = [];
    const app = {
      setLoginItemSettings(settings) {
        assert.deepEqual(settings, { name, path: target, args, openAtLogin: settings.openAtLogin });
        items = settings.openAtLogin ? [{ scope: 'user', name, args, enabled: true }] : [];
      },
      getLoginItemSettings(options) {
        assert.deepEqual(options, { path: '"' + target + '"', args });
        return { launchItems: [...items, { scope: 'machine', name, args, enabled: true }] };
      },
    };
    const startup = createAutostart({ root, node, electron, platform: 'win32', packaged, app });
    assert.equal(startup.enabled(), false);
    assert.equal(startup.setEnabled(true), true);
    items[0].enabled = false; // Disabled outside the app in Windows Settings.
    assert.equal(startup.enabled(), false);
    assert.equal(startup.setEnabled(true), true);
    assert.equal(startup.setEnabled(false), false);
  });
}
