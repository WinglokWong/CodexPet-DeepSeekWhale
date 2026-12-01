const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { resolveCodexExecutable } = require('./codex-path.cjs');
function formatUsage(result, locale = 'zh-CN') {
  locale = ['zh-CN', 'ja', 'en-US'].includes(locale) ? locale : 'zh-CN';
  const words = { 'zh-CN': ['短期', '每周', '5 小时', '重置：'], ja: ['短期', '週間', '5時間', 'リセット：'], 'en-US': ['Short-term', 'Weekly', '5-hour', 'Resets: '] }[locale];
  const buckets = result.rateLimitsByLimitId;
  const limit = buckets ? (buckets.codex || Object.values(buckets)[0]) : result.rateLimits;
  if (!limit) throw new Error('暂无额度数据');
  const lines = ['Codex Usage'];
  for (const [fallback, window] of [[words[0], limit.primary], [words[1], limit.secondary]]) {
    if (!window || typeof window.usedPercent !== 'number') continue;
    const label = window.windowDurationMins === 300 ? words[2] : window.windowDurationMins === 10080 ? words[1] : fallback;
    const remaining = Math.round(Math.max(0, Math.min(100, 100 - window.usedPercent)));
    lines.push(locale === 'ja' ? `${label} 残り ${remaining}%` : locale === 'en-US' ? `${label}: ${remaining}% remaining` : `${label}剩余 ${remaining}%`);
    if (Number.isFinite(window.resetsAt)) {
      lines.push(words[3] + new Date(window.resetsAt * 1000).toLocaleString(locale, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }));
    }
  }
  if (lines.length === 1) throw new Error('当前账户暂无可用额度窗口');
  return lines;
}
let pending, cached;
function readUsage(locale) {
  return readUsageData().then(result => formatUsage(result, locale));
}
function readUsageData() {
  if (cached && Date.now() - cached.at < 30000) return Promise.resolve(cached.lines);
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const { homedir } = require('node:os');
    const executable = resolveCodexExecutable();
    if (!executable) {
      reject(new Error('无法启动 Codex，请检查安装'));
      return;
    }
    const child = spawn(executable, ['app-server', '--stdio'], { cwd: homedir(), windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    const reader = createInterface({ input: child.stdout });
    let done = false;
    const finish = (error, lines) => {
      if (done) return;
      done = true; clearTimeout(timer); reader.close(); child.kill();
      if (error) reject(error); else { cached = { at: Date.now(), lines }; resolve(lines); }
    };
    const timer = setTimeout(() => finish(new Error('读取超时，请稍后重试')), 15000);
    const send = (id, method, params) => child.stdin.write(JSON.stringify({ id, method, params }) + '\n');
    child.on('error', () => finish(new Error('无法启动 Codex，请检查安装')));
    child.on('exit', () => { if (!done) finish(new Error('Codex 连接已断开')); });
    child.stdin.on('error', () => finish(new Error('Codex 连接失败')));
    reader.on('line', line => {
      let message; try { message = JSON.parse(line); } catch { return; }
      if (message.id !== 1 && message.id !== 2) return;
      if (message.error) return finish(new Error('读取失败，请确认 Codex 已登录'));
      if (message.id === 1) {
        child.stdin.write(JSON.stringify({ method: 'initialized' }) + '\n');
        send(2, 'account/rateLimits/read', { excludeResetCreditDetails: true });
      } else {
        try { finish(null, message.result); } catch (error) { finish(error); }
      }
    });
    send(1, 'initialize', { clientInfo: { name: 'codex-pet', version: '0.1' } });
  }).finally(() => { pending = null; });
  return pending;
}
module.exports = { readUsage, formatUsage };
