import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const require = createRequire(import.meta.url);
const i18n = require('../dsh-pet/dsh-pet/runtime/electron-helper/i18n.js');
const { formatUsage } = require('./usage.cjs');
test('all configured animation labels translate without changing action identifiers', () => {
  const source = readFileSync(new URL('../dsh-pet/dsh-pet/assets/config.jsonc', import.meta.url), 'utf8');
  const config = vm.runInNewContext('(' + source + ')');
  const a = config.animations;
  const names = [...a.idle, ...a.turn, ...a.drag, ...a.clicks, ...a.moves.actions.map(x => x.name), ...a.categories.flatMap(x => [x.id, ...x.actions]), ...Object.values(a.events).flat(2)];
  for (const locale of ['ja', 'en-US']) for (const anim of names) {
    const label = anim === '原地左转奔跑' ? '奔跑' : anim;
    const [translated] = i18n.menu([{ label, anim }], locale);
    assert.equal(translated.anim, anim);
    assert.ok(translated.label.length > 0);
    if (locale === 'en-US') assert.doesNotMatch(translated.label, /[\u4e00-\u9fff]/, label);
  }
  assert.equal(i18n.translate('✓ 标准 · 100%', 'en-US'), '✓ Standard · 100%');
  assert.equal(i18n.translate('✓ 简体中文', 'ja'), '✓ 简体中文');
  assert.equal(i18n.normalize('unsupported'), 'zh-CN');
});
test('usage percentages and dates use the selected locale', () => {
  const result = { rateLimits: { primary: { usedPercent: 23, windowDurationMins: 300, resetsAt: 1790000000 }, secondary: { usedPercent: 5, windowDurationMins: 10080 } } };
  assert.equal(formatUsage(result, 'en-US')[1], '5-hour: 77% remaining');
  assert.match(formatUsage(result, 'en-US')[2], /^Resets: /);
  assert.equal(formatUsage(result, 'ja')[1], '5時間 残り 77%');
  assert.equal(formatUsage(result)[1], '5 小时剩余 77%');
});
