import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, readdir, rm, stat, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, win32 } from 'node:path';
import { execFileSync } from 'node:child_process';
import api from './hook-config.cjs';
import hooks from './packaged-hooks.cjs';
import { EVENT_STATES } from './state.mjs';
const events = Object.keys(EVENT_STATES);
const commandFor = (root, name = 'DSWhale') => {
  const contents = root + '/' + name + '.app/Contents';
  return hooks.hookCommand({ platform: 'darwin', executable: contents + '/MacOS/' + name,
    script: contents + '/Resources/app/codex-pet/hook.mjs', eventsDir: '/data/events' });
};
const command = commandFor('/Applications');
const entry = command => ({ type: 'command', command, timeout: 3 });
test('recognizes only our generated command shapes, including escaped apostrophes', () => {
  for (const cmd of [command, commandFor('/Applications', 'Codex Pet'), commandFor("/Users/test's Apps"), "'/usr/local/bin/node' '/workspace/codex-pet/hook.mjs'"]) assert.equal(api.isPetHook(entry(cmd)), true);
  for (const cmd of ['echo codex-pet/hook.mjs', command + ' && echo other-task', command.replace('/MacOS/DSWhale', '/MacOS/Codex Pet'), commandFor('/Applications', 'Unrelated'), "'node' '/other/hook.mjs'", "'node' '/workspace/codex-pet/hook.mjs' --extra"]) assert.equal(api.isPetHook(entry(cmd)), false);
});
const oddDirectory = "桌宠 O'Brien & 50% ! ` $HOME ^ ’ “ (pet)";
test('Windows hook paths survive both shell parsers and moved installs replace only exact pet handlers', () => {
  const root = win32.join('D:\\Applications', oddDirectory);
  const options = { platform: 'win32', systemRoot: 'C:\\Windows', executable: win32.join(root, 'DSWhale.exe'),
    script: win32.join(root, 'resources/app/codex-pet/hook.mjs'), eventsDir: win32.join(root, 'events') };
  const cmd = hooks.hookCommand(options);
  assert.ok(cmd.startsWith('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe '));
  const direct = hooks.hookCommand({ ...options, systemRoot: 'D:\\My Windows' });
  assert.ok(direct.startsWith('[Environment]::'));
  assert.equal(api.isPetHook(entry(direct)), true);
  assert.match(cmd, /O''Brien/);
  assert.doesNotMatch(cmd, /[%!`$’“]/);
  assert.equal(api.isPetHook(entry(cmd)), true);
  const other = cmd.replace('Out-Null', 'Write-Output');
  assert.equal(api.isPetHook(entry(other)), false);
  assert.equal(api.isPetHook(entry(hooks.hookCommand({ ...options, script: 'D:\\tools\\other.mjs' }))), false);
  assert.throws(() => hooks.hookCommand({ ...options, eventsDir: 'D:\\bad"dir' }), /Windows/);
  const old = hooks.hookCommand({ ...options, executable: win32.join(root, 'Codex Pet.exe') });
  const unrelated = hooks.hookCommand({ ...options, executable: win32.join(root, 'Unrelated.exe') });
  const updated = api.synchronizePetHooks({ hooks: { Stop: [{ hooks: [entry(old), entry(other), entry(unrelated)] }] } }, cmd, ['Stop'], 'win32');
  assert.deepEqual(updated.hooks.Stop.flatMap(g => g.hooks).map(h => h.command), [other, unrelated, cmd]);
});
test('Windows honors platform-specific hook overrides and retains handlers for other platforms', () => {
  const overridden = { ...entry(command), commandWindows: 'echo other-windows-tool' };
  const existing = { ...entry('echo other-tool'), commandWindows: command };
  const config = { hooks: { Stop: [{ hooks: [overridden, existing] }] } };
  assert.equal(api.effectiveCommand(overridden, 'win32'), 'echo other-windows-tool');
  assert.deepEqual(api.synchronizePetHooks(config, command, ['Stop'], 'win32'), config);
  const onlyOverride = { hooks: { Stop: [{ hooks: [overridden] }] } };
  assert.deepEqual(api.synchronizePetHooks(onlyOverride, command, ['Stop'], 'win32').hooks.Stop.flatMap(g => g.hooks), [overridden, entry(command)]);
});
test('native Windows shells deliver hook stdin and literal Unicode paths', { skip: process.platform !== 'win32' }, async () => {
  const root = await mkdtemp(join(tmpdir(), oddDirectory));
  try {
    const script = join(root, 'hook.mjs');
    await copyFile(new URL('./hook.mjs', import.meta.url), script);
    await copyFile(new URL('./state.mjs', import.meta.url), join(root, 'state.mjs'));
    for (const shell of ['cmd.exe', 'powershell.exe']) {
      const eventsDir = join(root, shell + '-events');
      const cmd = hooks.hookCommand({ script, eventsDir });
      const isCmd = shell === 'cmd.exe';
      const args = isCmd ? ['/d', '/v:on', '/s', '/c', '"' + cmd + '"'] : ['-NoProfile', '-NonInteractive', '-Command', cmd];
      execFileSync(shell, args, { windowsVerbatimArguments: isCmd, windowsHide: true, timeout: 10000,
        input: JSON.stringify({ hook_event_name: 'Stop', session_id: '测试🐟' }) });
      const files = await readdir(eventsDir);
      assert.equal(files.length, 1, shell);
      const event = JSON.parse(await readFile(join(eventsDir, files[0]), 'utf8'));
      assert.equal(event.session, '测试🐟');
      assert.equal(event.event, 'Stop');
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});
test('consolidates old paths while preserving unrelated hooks and current metadata', () => {
  const keep = { ...entry(command), customMetadata: 'preserve' };
  const other = entry('echo other-tool');
  const current = { extra: { retain: true }, hooks: Object.fromEntries(events.map(e => [e, [
    { hooks: [entry(commandFor('/Volumes/Codex Pet 1', 'Codex Pet')), entry(commandFor('/Volumes/DSWhale')), other] },
    { hooks: [entry("'node' '/workspace/codex-pet/hook.mjs'")] },
    { matcher: '*', custom: 'keep', hooks: [keep, entry(command)] },
  ]])) };
  const updated = api.synchronizePetHooks(current, command, events);
  for (const event of events) {
    assert.deepEqual(updated.hooks[event], [{ hooks: [other] }, { matcher: '*', custom: 'keep', hooks: [keep] }]);
    assert.equal(current.hooks[event].length, 3);
  }
  assert.deepEqual(api.synchronizePetHooks(updated, command, events), updated);
  assert.deepEqual(updated.extra, current.extra);
});
test('installer backs up changes and repeated install preserves file bytes and mtime', async () => {
  const home = await mkdtemp(join(tmpdir(), 'pet-hook-install-'));
  try {
    const file = join(home, 'hooks.json');
    const before = JSON.stringify({ hooks: { Stop: [{ hooks: [entry(commandFor('/Volumes/Codex Pet', 'Codex Pet'))] }, { hooks: [entry('echo keep')] }] } });
    await writeFile(file, before);
    const env = { ...process.env, CODEX_HOME: home, CODEX_PET_BUNDLED_HOOK: '0' };
    execFileSync(process.execPath, ['codex-pet/install-hooks.mjs'], { env });
    const first = await readFile(file, 'utf8'); const mtime = (await stat(file)).mtimeMs;
    const backups = (await readdir(home)).filter(x => x.includes('.backup-'));
    assert.equal(backups.length, 1); assert.equal(await readFile(join(home, backups[0]), 'utf8'), before);
    execFileSync(process.execPath, ['codex-pet/install-hooks.mjs'], { env });
    assert.equal(await readFile(file, 'utf8'), first); assert.equal((await stat(file)).mtimeMs, mtime);
    assert.equal((await readdir(home)).filter(x => x.includes('.backup-')).length, 1);
    const updated = JSON.parse(first);
    for (const event of events) assert.equal(updated.hooks[event].flatMap(g => g.hooks).filter(api.isPetHook).length, 1);
    assert.ok(updated.hooks.Stop.flatMap(g => g.hooks).some(h => h.command === 'echo keep'));
  } finally { await rm(home, { recursive: true, force: true }); }
});
