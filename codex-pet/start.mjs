import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createPetServer } from './server.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const packageRoot = resolve(root, 'dsh-pet/dsh-pet');
const stateDir = resolve(root, '.pet-state');
const runtimeExecutable = process.platform === 'win32' ? 'electron.exe' : 'Electron.app/Contents/MacOS/Electron';
// Source-mode login startup supplies the same runtime the user launched.
const electron = process.argv[2] || process.env.CODEX_PET_ELECTRON_PATH || resolve(root, '.runtime/electron', runtimeExecutable);
if (!existsSync(electron)) throw new Error('Electron 未安装，请参阅 README.md 的安装步骤。');
await mkdir(resolve(stateDir, 'chromium'), { recursive: true });
const { server, config, basePath } = await createPetServer({ packageRoot, eventsDir: resolve(stateDir, 'events') });
await new Promise((resolveListen, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolveListen); });
const url = `http://127.0.0.1:${server.address().port}${basePath}/config`;
const env = { ...process.env, CODEX_PET: '1', CODEX_PET_PACKAGED: '0', CODEX_PET_USAGE_MODULE: resolve(root, 'codex-pet/usage.cjs'), CODEX_PET_DATA: resolve(stateDir, 'chromium'), DSH_PET_CONFIG_URL: url,
  CODEX_PET_AUTOSTART_MODULE: resolve(root, 'codex-pet/autostart.cjs'), CODEX_PET_ROOT: root, CODEX_PET_NODE: process.execPath,
  DSH_PET_HOST_PID: String(process.pid), DSH_PET_PETS: JSON.stringify(config.pets) };
delete env.ELECTRON_RUN_AS_NODE;
delete env.DSH_PET_BRIDGE;
const child = spawn(electron, [resolve(packageRoot, 'runtime/electron-helper/main.js')], { env, stdio: 'inherit' });
console.log('[DSWhale] Local service ready');
function stop() { child.kill(); server.close(); }
process.on('SIGINT', stop); process.on('SIGTERM', stop);
child.on('error', error => { console.error(error); server.close(); process.exitCode = 1; });
child.on('exit', code => { server.close(); process.exitCode = code ?? 0; });
