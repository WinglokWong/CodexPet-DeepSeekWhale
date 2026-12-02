import { execFileSync } from 'node:child_process';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const productName = 'DSWhale';
export const releaseName = 'CodexPet-DeepSeekWhale';
export const macVersion = '0.2.16';
export const windowsVersion = '0.2.14';
export const electronVersion = '43.3.0';

// Both distributions ship only the standalone app, never the development tree.
export async function stageApplication(stage, version) {
  const source = join(root, 'dsh-pet/dsh-pet');
  execFileSync(process.execPath, [join(source, 'scripts/build-desktop-core.mjs')], { cwd: source, stdio: 'inherit' });
  await mkdir(join(stage, 'codex-pet'), { recursive: true });
  const manifest = { name: 'codex-pet', productName, version, main: 'codex-pet/app-main.cjs', private: true };
  await writeFile(join(stage, 'package.json'), JSON.stringify(manifest, null, 2));
  for (const name of ['codex-pet-tray.png', 'codex-pet-tray@2x.png']) {
    await cp(join(root, 'packaging', name), join(stage, 'packaging', name));
  }
  for (const name of ['app-main.cjs', 'server.mjs', 'state.mjs', 'hook.mjs', 'install-hooks.mjs', 'usage.cjs',
    'autostart.cjs', 'packaged-hooks.cjs', 'codex-rpc.cjs', 'codex-path.cjs', 'windows-codex.cjs', 'trust-cache.cjs', 'hook-config.cjs', 'diagnostics.cjs']) {
    await cp(join(root, 'codex-pet', name), join(stage, 'codex-pet', name));
  }
  await cp(join(source, 'runtime'), join(stage, 'pet/runtime'), { recursive: true });
  for (const name of ['config.jsonc', 'webm', 'pic']) {
    await cp(join(source, 'assets', name), join(stage, 'pet/assets', name), { recursive: true });
  }
  for (const name of ['LICENSE', 'THIRD_PARTY_NOTICES.md', 'ASSET_LICENSE.md', 'RELEASE_CHECKLIST.md']) {
    await cp(join(root, name), join(stage, name));
  }
  await mkdir(join(stage, 'licenses'), { recursive: true });
  await cp(join(source, 'LICENSE'), join(stage, 'licenses/dsh-pet-MIT.txt'));
}

export async function copyElectronLicenses(electronDirectory, appDirectory) {
  await cp(join(electronDirectory, 'LICENSE'), join(appDirectory, 'licenses/Electron-LICENSE.txt'));
  await cp(join(electronDirectory, 'LICENSES.chromium.html'), join(appDirectory, 'licenses/LICENSES.chromium.html'));
}
