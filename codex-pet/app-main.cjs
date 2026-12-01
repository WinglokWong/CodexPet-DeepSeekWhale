const { app, dialog } = require('electron');
const { join } = require('node:path');
const { mkdirSync } = require('node:fs');

app.setName('DSWhale');
// Keep existing preferences, event hooks and Chromium state across the rename.
const data = process.env.CODEX_PET_TEST_DATA || join(app.getPath('appData'), 'Codex Pet');
mkdirSync(data, { recursive: true });
app.setPath('userData', data);
process.env.CODEX_PET = '1';
process.env.CODEX_PET_PACKAGED = '1';
process.env.CODEX_PET_DATA = data;
process.env.CODEX_PET_ROOT = join(__dirname, '..');
process.env.CODEX_PET_NODE = process.execPath;
process.env.CODEX_PET_USAGE_MODULE = join(__dirname, 'usage.cjs');
process.env.CODEX_PET_AUTOSTART_MODULE = join(__dirname, 'autostart.cjs');
process.env.CODEX_PET_EVENTS_DIR = join(data, 'events');
if (process.platform === 'darwin') {
  process.env.PATH = '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:' + (process.env.PATH || '');
}
delete process.env.DSH_PET_HOST_PID;
delete process.env.DSH_PET_BRIDGE;

async function launch() {
  // Set Chromium's DPI and Windows compositor options synchronously, before app ready.
  const startDesktop = require('../pet/runtime/electron-helper/main.js');
  if (process.env.DSH_PET_DPI_PROBE !== '1') {
    const { createPetServer } = await import('./server.mjs');
    const { server, config, basePath } = await createPetServer({ packageRoot: join(__dirname, '../pet'), eventsDir: process.env.CODEX_PET_EVENTS_DIR });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    process.env.DSH_PET_CONFIG_URL = `http://127.0.0.1:${server.address().port}${basePath}/config`;
    process.env.DSH_PET_PETS = JSON.stringify(config.pets);
    app.on('will-quit', () => server.close());
  }
  await startDesktop();
}
launch().catch(async error => {
  console.error(error);
  await app.whenReady();
    await dialog.showMessageBox({ type: 'error', message: 'DSWhale 启动失败', detail: error.message });
  app.exit(1);
});
