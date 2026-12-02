import assert from 'node:assert/strict';
import test from 'node:test';
import menu from '../dsh-pet/dsh-pet/runtime/electron-helper/codex-path-menu.js';

const desktop = String.raw`C:\Users\测试\OneDrive\Desktop`;
const shortcut = desktop + '\\Codex.lnk';
const cli = String.raw`D:\Program Files\Codex\resources\codex.exe`;
const win = { isDestroyed: () => false };

function fixture(initial = {}) {
  let prefs = { locale: 'en-US', ...initial };
  const found = [];
  const selected = [];
  const messages = [];
  let refreshes = 0;
  const dialog = {
    async showOpenDialog() { return { canceled: true, filePaths: [] }; },
    async showMessageBox(parent, { message, detail }) {
      assert.equal(parent, win);
      messages.push({ message, detail });
    },
  };
  const resolver = {
    setPreferredCodexPath(path) { selected.push(path); },
    async resolveWindowsCodexSelection(file) {
      found.push(file);
      return file === shortcut ? cli : null;
    },
    async resolveCodexExecutableAsync() { return selected.at(-1) || null; },
  };
  const getPreferences = () => ({ ...prefs });
  const menuFor = menu.createCodexPathMenu({
    desktopDirectory: desktop, dialog, resolver, readPreferences: getPreferences,
    writePreferences(value) { prefs = { ...value }; },
    refreshTray() { refreshes++; },
  });
  return {
    dialog, found, selected, messages, getPreferences, menu: () => menuFor(win),
    patchPrefs(patch) { Object.assign(prefs, patch); },
    refreshes: () => refreshes,
  };
}

test('native picker saves the CLI behind the chosen shortcut, preserves concurrent preferences and restores it at next launch', async () => {
  const app = fixture();
  const initial = app.menu();
  assert.equal(initial.label, 'Codex CLI Path');
  assert.equal(initial.submenu[2].enabled, false);
  assert.deepEqual(app.selected, [null]);
  let finishDialog;
  app.dialog.showOpenDialog = (parent, options) => {
    assert.equal(parent, win);
    assert.equal(options.defaultPath, desktop);
    assert.deepEqual(options.filters[0].extensions, ['exe', 'lnk']);
    return new Promise(resolve => { finishDialog = resolve; });
  };
  const picking = initial.submenu[0].click();
  await app.menu().submenu[0].click(); // Opening the other menu cannot start a second picker.
  app.patchPrefs({ size: 400 });
  finishDialog({ canceled: false, filePaths: [shortcut] });
  await picking;
  assert.deepEqual(app.getPreferences(), { locale: 'en-US', size: 400, codexCliPath: cli });
  assert.deepEqual(app.found, [shortcut]);
  assert.deepEqual(app.selected, [null, cli]);
  assert.equal(app.messages.at(-1).detail, cli);
  assert.equal(app.refreshes(), 1);

  const restarted = fixture(app.getPreferences());
  assert.deepEqual(restarted.selected, [cli]);
  assert.equal(restarted.menu().submenu[2].enabled, true);
  await restarted.menu().submenu[1].click();
  assert.equal(restarted.messages.at(-1).detail, cli);
  await restarted.menu().submenu[2].click();
  assert.deepEqual(restarted.selected, [cli, null]);
  assert.deepEqual(restarted.getPreferences(), { locale: 'en-US', size: 400 });
  assert.equal(restarted.menu().submenu[2].enabled, false);
});

test('cancel or a selection without a working CLI leaves the saved path in place', async () => {
  const app = fixture({ codexCliPath: cli });
  await app.menu().submenu[0].click();
  assert.equal(app.messages.length, 0);
  assert.equal(app.found.length, 0);
  app.dialog.showOpenDialog = async () => ({ canceled: false, filePaths: ['D:\\Tools\\Other.exe'] });
  await app.menu().submenu[0].click();
  assert.equal(app.messages.at(-1).message, 'No usable Codex CLI found at the selected location');
  assert.deepEqual(app.selected, [cli]);
  assert.equal(app.getPreferences().codexCliPath, cli);
  assert.equal(app.refreshes(), 0);
});
