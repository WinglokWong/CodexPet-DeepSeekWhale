import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnose } from './diagnostics.cjs';
import hooks from './packaged-hooks.cjs';
import i18n from '../dsh-pet/dsh-pet/runtime/electron-helper/i18n.js';
import { EVENT_STATES } from './state.mjs';
import { join } from 'node:path';
const options = { bundled: false, executable: '/node', script: '/pet/codex-pet/hook.mjs', codexHome: '/test' };
const command = hooks.hookCommand(options), events = Object.keys(EVENT_STATES);
const config = { hooks: Object.fromEntries(events.map(e => [e, [{ hooks: [{ type: 'command', command }] }]])) };
const base = { options, receipt: { receivedAt: null }, resolveExecutable: () => '/codex', checkExecutable() {}, read: async () => JSON.stringify(config) };
const trusted = { data: [{ hooks: events.map(e => ({ eventName: e[0].toLowerCase()+e.slice(1), handlerType: 'command', command, sourcePath: join('/test','hooks.json'), enabled: true, trustStatus: 'trusted' })) }] };
test('Windows diagnostics await discovery and distinguish a missing CLI from unavailable account or hook data', async () => {
  const executable = 'C:\\Users\\Tester\\Desktop\\Codex App\\resources\\codex.exe';
  const optionsWin = { ...options, platform: 'win32' };
  const selectedCommand = hooks.hookCommand(optionsWin);
  const installed = { hooks: Object.fromEntries(events.map(e => [e, [{ hooks: [{ type: 'command', command: selectedCommand }] }]])) };
  const input = { ...base, options: optionsWin, read: async () => JSON.stringify(installed) };
  let rpcPath;
  const found = await diagnose({ ...input, resolveExecutable: async () => executable,
    rpc: async (_method, _params, selected) => { rpcPath = selected.executable; return {}; } });
  assert.equal(rpcPath, executable);
  assert.equal(found.executable, executable);
  assert.equal(found.cli, true);
  assert.equal(found.trust, 'unknown');
  const missing = await diagnose({ ...input, resolveExecutable: async () => null });
  assert.equal(missing.executable, null);
  assert.ok(missing.lines.includes('未找到 Windows 版 Codex CLI'));
  assert.ok(missing.lines.includes('在“Codex CLI 路径”中选择 Codex 程序或快捷方式'));
});
test('Windows diagnostics count the command Codex will run', async () => {
  const windows = { ...options, platform: 'win32', executable: 'C:\\Tools\\node.exe', script: 'C:\\pet\\codex-pet\\hook.mjs' };
  const expected = hooks.hookCommand(windows);
  for (const [handler, status] of [
    [{ command: 'other', commandWindows: expected }, 'installed'],
    [{ command: expected, commandWindows: 'other' }, 'missing'],
  ]) {
    const config = { hooks: Object.fromEntries(events.map(e => [e, [{ hooks: [{ type: 'command', ...handler }] }]])) };
    const result = await diagnose({ options: windows, resolveExecutable: () => null, read: async () => JSON.stringify(config) });
    assert.equal(result.installation, status);
  }
});
test('diagnostics distinguish trusted/no event, accepted event and RPC failure', async () => {
  const noEvent = await diagnose({ ...base, rpc: async () => trusted });
  assert.equal(noEvent.trust, 'trusted'); assert.ok(noEvent.lines.includes('请新建任务，执行后再检查'));
  const active = await diagnose({ ...base, receipt: { receivedAt: 100 }, rpc: async () => trusted });
  assert.ok(active.lines.includes('事件：本次启动已收到'));
  const failed = await diagnose({ ...base, rpc: async () => { throw new Error('unsupported'); } });
  assert.equal(failed.trust, 'unknown'); assert.ok(!failed.lines.includes('信任：请在 /hooks 中审核'));
  for (const line of [...noEvent.lines, ...active.lines, ...failed.lines]) {
    assert.notEqual(i18n.translate(line,'ja'),line); assert.notEqual(i18n.translate(line,'en-US'),line);
  }
});
test('diagnostics distinguish malformed, missing, partial and duplicate configuration without mutation', async () => {
  const malformed = await diagnose({ ...base, read: async () => '{' }); assert.equal(malformed.installation,'unknown');
  const missing = await diagnose({ ...base, read: async () => { throw Object.assign(new Error(),{code:'ENOENT'}); } }); assert.equal(missing.installation,'missing');
  const partial = await diagnose({ ...base, read: async () => JSON.stringify({hooks:{Stop:config.hooks.Stop}}) }); assert.equal(partial.installation,'partial');
  const duplicate = structuredClone(config); duplicate.hooks.Stop.push(config.hooks.Stop[0]);
  assert.equal((await diagnose({...base,read:async()=>JSON.stringify(duplicate),rpc:async()=>trusted})).duplicates,true);
  assert.equal((await diagnose({...base,resolveExecutable:()=> 'codex'})).cli,false);
});
