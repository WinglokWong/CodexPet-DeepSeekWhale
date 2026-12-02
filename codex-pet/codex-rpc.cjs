const { spawn } = require('node:child_process');
const { homedir } = require('node:os');
const { createInterface } = require('node:readline');
const { resolveCodexExecutableAsync } = require('./codex-path.cjs');

const windowsPathHint = '在“Codex CLI 路径”中选择 Codex 程序或快捷方式';

async function requestCodex(method, params, { executable, timeoutMs = 4000 } = {}) {
  if (executable === undefined) executable = await resolveCodexExecutableAsync();
  if (!executable) {
    throw new Error(process.platform === 'win32'
      ? '未找到 Windows 版 Codex CLI\n' + windowsPathHint
      : '无法启动 Codex，请检查安装');
  }
  return new Promise((resolve, reject) => {
    // Stdio is the default, including in CLI releases predating the --stdio alias.
    const child = spawn(executable, ['app-server'], { cwd: homedir(), stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
    const reader = createInterface({ input: child.stdout });
    let done = false;
    function finish(error, result) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reader.close();
      child.kill();
      if (error) reject(error);
      else resolve(result);
    }
    const timer = setTimeout(() => finish(new Error('读取超时，请稍后重试')), timeoutMs);
    const send = value => child.stdin.write(JSON.stringify(value) + '\n');
    child.once('error', () => finish(new Error(process.platform === 'win32'
      ? '已找到 Codex，但无法启动\n' + windowsPathHint
      : '无法启动 Codex，请检查安装')));
    child.once('close', () => finish(new Error('Codex 连接已断开')));
    child.stdin.on('error', () => finish(new Error('Codex 连接失败')));
    reader.on('line', line => {
      let msg;
      try { msg = JSON.parse(line); } catch { return; }
      if (msg?.id !== 1 && msg?.id !== 2) return;
      if (msg.error) {
        const message = method === 'account/rateLimits/read'
          ? '读取失败，请确认 Codex 已登录' : msg.error.message || 'Codex 状态查询失败';
        return finish(new Error(message));
      }
      if (msg.id === 1) {
        send({ method: 'initialized' });
        send({ id: 2, method, params });
      } else {
        finish(null, msg.result);
      }
    });
    send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'codex-pet', version: '0.2.14' }, capabilities: { experimentalApi: true } } });
  });
}
module.exports = { requestCodex, windowsPathHint };
