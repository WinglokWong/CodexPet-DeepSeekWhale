import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// Run against the modules shipped inside the Windows ZIP and an official native CLI.
assert.equal(process.platform, 'win32');
const [app, npmCli] = process.argv.slice(2).map(file => resolve(file));
const require = createRequire(join(app, 'resources/app/package.json'));
const { resolveCodexExecutableAsync, resolveWindowsCodexSelection } = require('./codex-pet/codex-path.cjs');
const { requestCodex } = require('./codex-pet/codex-rpc.cjs');
const profile = await mkdtemp(join(tmpdir(), 'DSWhale 测试 '));
try {
  const desktop = join(profile, 'Desktop');
  const appDir = join(profile, '安装目录', 'Codex');
  const gui = join(appDir, 'Codex.exe');
  const cli = join(appDir, 'resources', 'codex.exe');
  const powershell = join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
  Object.assign(process.env, {
    USERPROFILE: profile,
    LOCALAPPDATA: join(profile, 'AppData/Local'),
    APPDATA: join(profile, 'AppData/Roaming'),
    CODEX_HOME: join(profile, '.codex'),
    PATH: [join(process.env.SystemRoot, 'System32'), dirname(powershell)].join(';'),
  });
  delete process.env.CODEX_PET_CODEX_PATH;
  await mkdir(process.env.CODEX_HOME, { recursive: true });
  await mkdir(desktop);
  await cp(dirname(npmCli), dirname(cli), { recursive: true });
  // Use a real GUI executable as the launcher stand-in. Only the bundled CLI speaks app-server.
  await copyFile(join(app, 'DSWhale.exe'), gui);
  const shortcut = join(desktop, 'Codex.lnk');
  execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', [
    '$ErrorActionPreference = "Stop"',
    '$s = (New-Object -ComObject WScript.Shell).CreateShortcut($env:DSWHALE_TEST_LINK)',
    '$s.TargetPath = $env:DSWHALE_TEST_GUI',
    '$s.Save()',
  ].join('; ')], { env: { ...process.env, DSWHALE_TEST_LINK: shortcut, DSWHALE_TEST_GUI: gui } });

  const detected = await resolveCodexExecutableAsync({ home: profile, env: process.env, desktopPaths: [desktop] });
  assert.equal(detected, cli, 'desktop shortcut should resolve to the bundled CLI outside PATH');
  assert.equal(await resolveWindowsCodexSelection(shortcut), cli, 'choosing a desktop shortcut should resolve its target');
  assert.equal(await resolveWindowsCodexSelection(gui), cli, 'choosing a GUI launcher should use its CLI');
  assert.equal(await resolveWindowsCodexSelection(cli), cli, 'choosing the native CLI should use it directly');
  const result = await requestCodex('account/read', { refreshToken: false }, { executable: detected });
  assert.equal(result.account, null, 'the isolated Codex home should be signed out');
  console.log('PASS: discovered desktop Codex outside PATH and completed a real local app-server request');
} finally {
  await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
}
