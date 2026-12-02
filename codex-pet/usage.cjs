const { resolveCodexExecutableAsync } = require('./codex-path.cjs');
const { requestCodex } = require('./codex-rpc.cjs');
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
// An in-flight request for a previous CLI must not supply the newly selected CLI's quota.
const pending = new Map();
let cached;
async function readUsage(locale) {
  const executable = await resolveCodexExecutableAsync();
  if (cached && cached.executable === executable && Date.now() - cached.at < 30000) {
    return formatUsage(cached.result, locale);
  }
  if (!pending.has(executable)) {
    const request = requestCodex('account/rateLimits/read', { excludeResetCreditDetails: true }, { executable, timeoutMs: 15000 })
      .then(result => {
        cached = { executable, at: Date.now(), result };
        return result;
      })
      .finally(() => pending.delete(executable));
    pending.set(executable, request);
  }
  return formatUsage(await pending.get(executable), locale);
}
module.exports = { readUsage, formatUsage };
