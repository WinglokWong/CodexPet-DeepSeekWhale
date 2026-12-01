const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { resolveCodexExecutable } = require('./codex-path.cjs');
const { homedir } = require('node:os');
function requestCodex(method, params) {
  const executable = resolveCodexExecutable();
  return new Promise((resolve, reject) => {
    if (!executable) return reject(new Error('无法启动 Codex，请检查安装'));
    const child = spawn(executable, ['app-server', '--stdio'], { cwd: homedir(), stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
    const reader = createInterface({ input: child.stdout });
    let done = false;
    const finish = (error, result) => {
      if (done) return;
      done = true; clearTimeout(timer); reader.close(); child.kill();
      if (error) reject(error); else resolve(result);
    };
    const timer = setTimeout(() => finish(new Error('Codex 状态查询超时')), 4000);
    const send = value => child.stdin.write(JSON.stringify(value) + '\n');
    child.on('error', error => finish(error));
    child.on('exit', () => finish(new Error('Codex 状态连接关闭')));
    child.stdin.on('error', error => finish(error));
    reader.on('line', line => {
      let msg; try { msg = JSON.parse(line); } catch { return; }
      if (msg.id !== 1 && msg.id !== 2) return;
      if (msg.error) return finish(new Error(msg.error.message || 'Codex 状态查询失败'));
      if (msg.id === 1) {
        send({ method: 'initialized' });
        send({ id: 2, method, params });
      } else finish(null, msg.result);
    });
    send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'codex-pet', version: '0.2.3' }, capabilities: { experimentalApi: true } } });
  });
}
module.exports = { requestCodex };
