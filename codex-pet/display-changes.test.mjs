import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import scheduler from '../dsh-pet/dsh-pet/runtime/electron-helper/display-changes.js';

function observe(t, macDesktopPet = true) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const primary = { id: 1, bounds: { x: 0, y: 0, width: 1920, height: 1080 }, rotation: 0, scaleFactor: 1 };
  const screen = new EventEmitter();
  screen.getPrimaryDisplay = () => primary;
  const counts = { geometry: 0, scales: 0 };
  const stop = scheduler.watchDisplayChanges(screen, {
    macDesktopPet, updateGeometry: () => counts.geometry++, probeScale: () => counts.scales++,
  });
  t.after(stop);
  return { screen, primary, counts, stop, tick: ms => t.mock.timers.tick(ms) };
}

test('Mac app and Dock work-area transitions update geometry without launching DPI probes', t => {
  const { screen, primary, counts, tick } = observe(t);
  for (let n = 0; n < 5; n++) {
    screen.emit('display-metrics-changed', {}, primary, ['workArea']);
    tick(1400);
  }
  assert.deepEqual(counts, { geometry: 5, scales: 0 });
});

test('Mac primary display and scale changes are coalesced, even when the reported scale stays forced', t => {
  const { screen, primary, counts, tick, stop } = observe(t);
  screen.emit('display-metrics-changed', {}, { id: 2 }, ['rotation']);
  tick(1500);
  assert.deepEqual(counts, { geometry: 1, scales: 0 });

  screen.emit('display-metrics-changed', {}, primary, ['scaleFactor']);
  tick(400);
  screen.emit('display-metrics-changed', {}, primary, ['workArea']);
  tick(900);
  assert.deepEqual(counts, { geometry: 3, scales: 1 });

  primary.id = 2;
  screen.emit('display-metrics-changed', {}, primary, ['workArea']);
  tick(1300);
  assert.equal(counts.scales, 2);
  primary.bounds.width = 1440;
  screen.emit('display-metrics-changed', {}, primary, ['bounds']);
  tick(1300);
  assert.equal(counts.scales, 3);

  screen.emit('display-removed', {}, { id: 1 });
  tick(450);
  screen.emit('display-added', {}, { id: 3 });
  tick(1000);
  assert.equal(counts.scales, 3);
  tick(300);
  assert.equal(counts.scales, 4);

  screen.emit('display-added', {}, { id: 4 });
  stop();
  const previous = { ...counts };
  screen.emit('display-removed', {}, { id: 4 });
  tick(2000);
  assert.deepEqual(counts, previous);
});

test('other desktop platforms retain delayed DPI probing after display events', t => {
  const { screen, primary, counts, tick } = observe(t, false);
  screen.emit('display-metrics-changed', {}, primary, ['workArea']);
  tick(1300);
  assert.deepEqual(counts, { geometry: 1, scales: 1 });
});
