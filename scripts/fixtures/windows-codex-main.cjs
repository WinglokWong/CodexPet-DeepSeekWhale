const assert = require('node:assert/strict');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { app, shell } = require('electron');

const { USERPROFILE: profile, DSWHALE_TEST_APP: production, DSWHALE_TEST_GUI: gui,
  DSWHALE_TEST_CLI: cli, DSWHALE_TEST_RESULT: report } = process.env;
const modules = join(production, 'resources/app/codex-pet');
const { resolveCodexExecutableAsync, resolveWindowsCodexSelection } = require(join(modules, 'codex-path.cjs'));
const { requestCodex } = require(join(modules, 'codex-rpc.cjs'));

app.setPath('userData', join(profile, 'chromium'));
app.whenReady().then(async () => {
  const desktop = join(profile, 'Desktop');
  const shortcut = join(desktop, 'Codex.lnk');
  assert.ok(shell.writeShortcutLink(shortcut, 'create', { target: gui }));
  assert.equal(shell.readShortcutLink(shortcut).target, gui);
  const detected = await resolveCodexExecutableAsync({ home: profile, env: process.env, desktopPaths: [desktop] });
  assert.equal(detected, cli, 'automatic discovery should resolve the shortcut to its bundled CLI');
  assert.equal(await resolveWindowsCodexSelection(shortcut), cli, 'choosing the shortcut should work');
  assert.equal(await resolveWindowsCodexSelection(gui), cli, 'choosing the GUI launcher should work');
  assert.equal(await resolveWindowsCodexSelection(cli), cli, 'choosing the CLI directly should work');
  const result = await requestCodex('account/read', { refreshToken: false }, { executable: detected });
  assert.equal(result.account, null, 'the isolated Codex home should be signed out');
  writeFileSync(report, 'ok');
  app.exit(0);
}).catch(error => {
  writeFileSync(report, error.stack || String(error));
  app.exit(1);
});
