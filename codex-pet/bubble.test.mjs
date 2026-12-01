import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { PetState } from './state.mjs';
const require = createRequire(import.meta.url);
const i18n = require('../dsh-pet/dsh-pet/runtime/electron-helper/i18n.js');
const helper = new URL('../dsh-pet/dsh-pet/runtime/electron-helper/', import.meta.url);
function fixture(pool) {
  let expire;
  const classes = new Set();
  const bubble = { textContent: '', set innerHTML(_) { this.textContent = ''; }, appendChild(el) { this.textContent += el.textContent; }, classList: { add: x => classes.add(x), remove: x => classes.delete(x), toggle(x,v) { if(v) classes.add(x); else classes.delete(x); } } };
  const document = { documentElement: {}, createElement: () => ({ textContent: '' }) };
  const context = vm.createContext({ document, window: { PetI18n: i18n, __dshPetDebug: {}, clearTimeout() {}, setTimeout(fn) { expire = fn; return 1; }, petBridge: { preferences: async patch => patch } }, S: { WORK_STATUS_INDEX: { thinking: 0, working: 1, result: 2, waiting: 3, success: 4, error: 5 }, MEME_BUBBLE_CLASS: 'meme', poolIncludes: () => false, pickSlot: x => x }, BUBBLE_DURATION_MS: 10000 });
  vm.runInContext(readFileSync(new URL('sprite.js', helper), 'utf8') + '\n' + readFileSync(new URL('events.js', helper), 'utf8') + '\nglobalThis.Sprite = PetSprite;', context);
  const s = Object.create(context.Sprite.prototype);
  Object.assign(s, { pet: { workStatusEnabled: true }, animations: { events: { workStatus: pool } }, bubble, locale: 'zh-CN', workTimer: null });
  const played = [];
  s.stopMove = () => {};
  s.switchTo = name => played.push(name);
  s.playOnce = name => played.push(name);
  return { s, played, classes, expire: () => expire() };
}
test('message key comes from state and has all three languages', () => {
  for (const [event,state] of [['UserPromptSubmit','thinking'],['PreToolUse','working'],['PermissionRequest','waiting'],['PreCompact','result'],['Stop','success']]) {
    const s = new PetState(); s.accept({event,session:'test',at:100},100);
    assert.equal(s.snapshot(100).messageKey, 'status.'+state);
  }
  for(const state of ['thinking','working','waiting','result','success','error']) for(const locale of i18n.locales) assert.ok(i18n.message('status.'+state, locale));
  assert.equal(new PetState().snapshot(100).messageKey, null);
  assert.equal(i18n.message('unknown', 'en-US', 'original text'), 'original text');
});
test('missing animations still display bubbles, switching language does not play an animation', async () => {
  const { s, played } = fixture(undefined);
  s.onWorkTick({state:'thinking', messageKey:'status.thinking'},1);
  assert.equal(s.bubble.textContent,'Codex 正在思考…');
  await s.setCodexPreference('locale:en-US');
  assert.equal(s.bubble.textContent,'Codex is thinking…');
  await s.setCodexPreference('locale:ja');
  assert.equal(s.bubble.textContent,'Codex が考えています…');
  assert.deepEqual(played,[]);
});
test('existing animation still plays once on status event, not on locale changes', async () => {
  const { s, played } = fixture(['thinking-animation']);
  s.onWorkTick({state:'thinking', messageKey:'status.thinking'},1);
  await s.setCodexPreference('locale:en-US');
  assert.deepEqual(played,['thinking-animation']);
});
test('legacy task text and terminal bubble timeout work without an animation', () => {
  const { s, classes, expire } = fixture([]);
  s.onWorkTick({state:'success',task:'这一轮完成啦！'},1);
  assert.equal(s.bubble.textContent,'这一轮完成啦！');
  expire(); assert.equal(classes.has('is-on'),false);
  s.onWorkTick({state:'success',messageKey:'status.success'},2);
  assert.equal(classes.has('is-on'),false);
  s.onWorkTick({state:null},3);
  assert.equal(s.workMessageKey,null);
});
