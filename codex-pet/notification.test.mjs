import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../dsh-pet/dsh-pet/runtime/electron-helper/sprite.js', import.meta.url), 'utf8');
function fixture(installHooks) {
  let expire;
  const context = vm.createContext({ window: { petBridge: { installHooks } }, clearTimeout() {}, setTimeout(fn, ms) { assert.equal(ms, 12000); expire = fn; return 1; } });
  vm.runInContext(source + '\nglobalThis.Sprite = PetSprite;', context);
  const sprite = Object.create(context.Sprite.prototype);
  sprite.ac = { signal: { aborted: false } };
  sprite.renderBubble = () => {};
  return { sprite, expire: () => expire() };
}
test('hook install result displays inline and clears automatically', async () => {
  const { sprite, expire } = fixture(async () => ({ lines: ['任务联动已安装'] }));
  await sprite.showHookInstallResult();
  assert.equal(sprite.usageLines[0], '任务联动已安装');
  expire(); assert.equal(sprite.usageLines, null);
});
test('hook install failure also clears without a modal dialog', async () => {
  const { sprite, expire } = fixture(async () => { throw new Error('IPC failed'); });
  await sprite.showHookInstallResult();
  assert.match(sprite.usageLines[0], /失败/);
  expire(); assert.equal(sprite.usageLines, null);
});
test('late install response does not overwrite a newer Usage bubble', async () => {
  let finish;
  const { sprite } = fixture(() => new Promise(resolve => { finish = resolve; }));
  const pending = sprite.showHookInstallResult();
  sprite.usageRequest++; sprite.usageLines = ['Codex Usage'];
  finish({ lines: ['任务联动已安装'] }); await pending;
  assert.equal(sprite.usageLines[0], 'Codex Usage');
});
