'use strict';

function primaryDisplayKey({ id, bounds, rotation, scaleFactor }) {
  return [id, bounds.x, bounds.y, bounds.width, bounds.height, rotation, scaleFactor].join(':');
}

function watchDisplayChanges(screen, { macDesktopPet, updateGeometry, probeScale }) {
  let geometryTimer, scaleTimer;
  let primaryKey = macDesktopPet && probeScale ? primaryDisplayKey(screen.getPrimaryDisplay()) : null;

  // Electron supplies changedMetrics only for display-metrics-changed.
  function changed(_event, display, changedMetrics) {
    clearTimeout(geometryTimer);
    geometryTimer = setTimeout(updateGeometry, 300);
    if (!probeScale) return;

    if (macDesktopPet) {
      const primary = screen.getPrimaryDisplay();
      const nextKey = primaryDisplayKey(primary);
      // A Space, menu bar or Dock transition can change workArea whenever an
      // app is activated. The pet needs the new geometry, but its DPI is unaffected.
      // An explicit scaleFactor event matters even when Chromium reports a forced 1.
      const probe = !changedMetrics || nextKey !== primaryKey ||
        (display.id === primary.id && changedMetrics.includes('scaleFactor'));
      primaryKey = nextKey;
      if (!probe) return;
    }

    clearTimeout(scaleTimer);
    scaleTimer = setTimeout(probeScale, 1300);
    scaleTimer.unref?.();
  }

  const events = ['display-metrics-changed', 'display-added', 'display-removed'];
  for (const event of events) screen.on(event, changed);
  return () => {
    for (const event of events) screen.removeListener(event, changed);
    clearTimeout(geometryTimer);
    clearTimeout(scaleTimer);
  };
}

module.exports = { watchDisplayChanges };
