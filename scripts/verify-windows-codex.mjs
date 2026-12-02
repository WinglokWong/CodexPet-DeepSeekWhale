import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

assert.equal(process.platform, 'win32');
const [app, npmCli] = process.argv.slice(2).map(file => resolve(file));
const profile = await mkdtemp(join(tmpdir(), 'DSWhale 测试 '));
try {
  const runtime = join(profile, 'test-runtime');
  const entry = join(runtime, 'resources/app');
  const desktop = join(profile, 'Desktop');
  const gui = join(profile, '安装目录', 'Codex', 'Codex.exe');
  const cli = join(dirname(gui), 'resources', 'codex.exe');
  const report = join(profile, 'result.txt');
  const system = join(process.env.SystemRoot, 'System32');
  // Run with Electron's native Unicode shell-link APIs, using a disposable entry
  // and the exact resolver/RPC modules from the original, untouched portable ZIP.
  await cp(app, runtime, { recursive: true, filter: file => file !== join(app, 'resources/app') });
  await mkdir(entry, { recursive: true });
  await writeFile(join(entry, 'package.json'), JSON.stringify({ name: 'dswhale-cli-check', main: 'main.cjs' }));
  await copyFile(new URL('./fixtures/windows-codex-main.cjs', import.meta.url), join(entry, 'main.cjs'));
  await mkdir(desktop);
  await mkdir(join(profile, '.codex'));
  await mkdir(join(profile, 'chromium'));
  await cp(dirname(npmCli), dirname(cli), { recursive: true });
  // The launcher stand-in is a real GUI executable; only the adjacent CLI speaks app-server.
  await copyFile(join(app, 'DSWhale.exe'), gui);
  const env = { ...process.env, USERPROFILE: profile, LOCALAPPDATA: join(profile, 'AppData/Local'),
    APPDATA: join(profile, 'AppData/Roaming'), CODEX_HOME: join(profile, '.codex'),
    DSWHALE_TEST_APP: app, DSWHALE_TEST_GUI: gui, DSWHALE_TEST_CLI: cli, DSWHALE_TEST_RESULT: report };
  // Node env objects are case-sensitive after spreading process.env.
  for (const key of Object.keys(env)) {
    if (['PATH', 'CODEX_PET_CODEX_PATH', 'ELECTRON_RUN_AS_NODE'].includes(key.toUpperCase())) delete env[key];
  }
  env.PATH = [system, join(system, 'WindowsPowerShell/v1.0')].join(';');
  const child = spawnSync(join(runtime, 'DSWhale.exe'), [], { env, timeout: 60000, encoding: 'utf8' });
  if (child.error) throw child.error;
  const result = await readFile(report, 'utf8').catch(() => 'Missing Electron result: ' + child.stderr);
  assert.equal(child.status, 0, result);
  assert.equal(result, 'ok');
  console.log('PASS: discovered a Unicode desktop shortcut outside PATH and completed a native Codex app-server request');
} finally {
  await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
}
