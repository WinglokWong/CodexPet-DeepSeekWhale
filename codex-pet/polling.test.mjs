import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../dsh-pet/dsh-pet/runtime/electron-helper/events.js', import.meta.url), 'utf8');
test('Codex mode removes empty broadcasts but preserves work polling; upstream keeps broadcasts', async () => {
  for (const codexMode of [true, false]) {
    let broadcasts = 0, workRequests = 0;
    const timers = [];
    const ctx = vm.createContext({
      PetSprite: function() {}, window: { petBridge: { codexMode } }, loopsStarted: false,
      sprites: [{ pet: { balanceEnabled: false, workStatusEnabled: true }, startWhisperLoop() {}, startBroadcastLoop() { broadcasts++; }, onWorkTick() {} }],
      S: { fetchWorkStatus: async () => { workRequests++; return { ts: 0 }; } },
      WORK_STATUS_URL: '/work-status', workTick: 0, setTimeout: (fn, ms) => timers.push({ fn, ms }),
    });
    vm.runInContext(source + '\nstartLoops();', ctx);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(broadcasts, codexMode ? 0 : 1);
    assert.equal(workRequests, 1);
    assert.equal(timers[0].ms, 1000);
    await timers[0].fn();
    assert.equal(workRequests, 2);
  }
});
