const assert = require('node:assert/strict');
const { readFileSync, realpathSync, writeFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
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
  // Explorer expands 8.3 path components such as RUNNER~1 when it writes the link.
  const canonical = realpathSync.native;
  assert.equal(canonical(shell.readShortcutLink(shortcut).target), canonical(gui));
  const detected = await resolveCodexExecutableAsync({ home: profile, env: process.env, desktopPaths: [desktop] });
  if (!detected) {
    const image = readFileSync(cli);
    const subsystem = image.readUInt16LE(image.readUInt32LE(60) + 92);
    const probe = spawnSync(cli, ['--version'], { encoding: 'utf8', timeout: 10000, windowsHide: true });
    throw new Error(`Desktop CLI discovery failed (PE subsystem ${subsystem}, version exit ${probe.status}, ${probe.stdout} ${probe.stderr})`);
  }
  const expected = canonical(cli);
  assert.equal(canonical(detected), expected, 'automatic discovery should resolve the shortcut to its bundled CLI');
  assert.equal(canonical(await resolveWindowsCodexSelection(shortcut)), expected, 'choosing the shortcut should work');
  assert.equal(canonical(await resolveWindowsCodexSelection(gui)), expected, 'choosing the GUI launcher should work');
  assert.equal(canonical(await resolveWindowsCodexSelection(cli)), expected, 'choosing the CLI directly should work');
  const result = await requestCodex('account/read', { refreshToken: false }, { executable: detected });
  assert.equal(result.account, null, 'the isolated Codex home should be signed out');
  writeFileSync(report, 'ok');
  app.exit(0);
}).catch(error => {
  writeFileSync(report, error.stack || String(error));
  app.exit(1);
});
