const { readFile } = require('node:fs/promises');
const { accessSync, constants } = require('node:fs');
const { join } = require('node:path');
const { homedir } = require('node:os');
const { resolveCodexExecutableAsync } = require('./codex-path.cjs');
const { effectiveCommand } = require('./hook-config.cjs');
const { hookCommand, allHooksTrusted } = require('./packaged-hooks.cjs');
const { requestCodex, windowsPathHint } = require('./codex-rpc.cjs');

async function diagnose({ options = {}, receipt = null, resolveExecutable = resolveCodexExecutableAsync, checkExecutable = p => { accessSync(p, constants.X_OK); }, read = readFile, rpc = requestCodex } = {}) {
  const { EVENT_STATES } = await import('./state.mjs');
  const events = Object.keys(EVENT_STATES);
  const source = join(options.codexHome || process.env.CODEX_HOME || join(homedir(), '.codex'), 'hooks.json');
  let executable = null;
  try {
    const path = await resolveExecutable();
    if (path && path !== 'codex') {
      checkExecutable(path);
      executable = path;
    }
  } catch {}
  const cli = Boolean(executable);
  const windows = (options.platform || process.platform) === 'win32';
  let installation = 'unknown', duplicates = false;
  const command = hookCommand(options);
  try {
    const config = JSON.parse(await read(source, 'utf8'));
    const counts = events.map(event => (config.hooks?.[event] || []).filter(group => group.enabled !== false && (!group.matcher || group.matcher === '*')).flatMap(group => group.hooks || []).filter(h => h.type === 'command' && h.enabled !== false && effectiveCommand(h, options.platform) === command).length);
    installation = counts.every(n => n > 0) ? 'installed' : counts.some(n => n > 0) ? 'partial' : 'missing';
    duplicates = counts.some(n => n > 1);
  } catch (e) { if (e.code === 'ENOENT') installation = 'missing'; }
  let trust = 'unknown';
  if (cli && installation === 'installed') {
    try {
      const result = await rpc('hooks/list', { cwds: [homedir()] }, { executable });
      // An unavailable/unsupported RPC is not evidence of an untrusted hook.
      if (Array.isArray(result?.data) && result.data.length === 1 && !result.data[0].errors?.length && Array.isArray(result.data[0].hooks)) {
        trust = allHooksTrusted(result, command, events, source, options.platform) ? 'trusted' : 'untrusted';
      }
    } catch {}
  }
  const missing = windows ? '未找到 Windows 版 Codex CLI' : 'Codex：未找到可执行程序';
  const lines = ['Codex 联动检查', cli ? 'Codex：已找到' : missing, {
    installed: 'Hooks：已安装', partial: 'Hooks：安装不完整', missing: 'Hooks：未安装或路径已变化', unknown: 'Hooks：配置无法读取',
  }[installation], { trusted: '信任：已确认', untrusted: '信任：请在 /hooks 中审核', unknown: '信任：暂时无法确认' }[trust]];
  if (duplicates) lines.push('Hooks：发现重复条目');
  lines.push(receipt === null ? '事件：本地服务检查失败' : receipt.receivedAt ? '事件：本次启动已收到' : '事件：本次启动尚未收到');
  if (!cli) lines.push(windows ? windowsPathHint : '请先安装 Codex，再重试');
  else if (installation === 'missing' || installation === 'partial' || duplicates) lines.push('请重新安装任务联动');
  else if (installation === 'unknown') lines.push('请检查 hooks 配置文件');
  else if (trust === 'unknown') lines.push('请在 Codex CLI 检查 /hooks');
  else if (trust === 'trusted' && !receipt?.receivedAt) lines.push('请新建任务，执行后再检查');
  return { lines, cli, executable, installation, trust, duplicates, receivedAt: receipt?.receivedAt || null };
}
module.exports = { diagnose };
