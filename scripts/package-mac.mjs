import { packager } from '@electron/packager';
import { cp, mkdir, writeFile, rm, symlink } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { copyElectronLicenses, electronVersion, macVersion as version, productName, releaseName, root, stageApplication } from './stage-app.mjs';

const architectures = process.argv.slice(2).length ? process.argv.slice(2) : ['arm64', 'x64'];
if (process.platform !== 'darwin') throw new Error('请在 macOS 上打包');
if (architectures.some(arch => !['arm64', 'x64'].includes(arch))) throw new Error('仅支持 arm64 / x64');
const stage = join(root, 'build/mac-app');
await rm(stage, { recursive: true, force: true });
await stageApplication(stage, version);
await cp(join(root, 'packaging/安装说明.txt'), join(stage, '安装说明.txt'));
for (const arch of architectures) {
  const paths = await packager({ dir: stage, name: productName, appBundleId: 'local.codex-pet.desktop',
    icon: join(root, 'packaging/codex-pet.icns'),
    appVersion: version, buildVersion: version, electronVersion, platform: 'darwin', arch,
    out: join(root, 'dist'), overwrite: true, prune: false, asar: false,
    download: { mirrorOptions: { mirror: 'https://npmmirror.com/mirrors/electron/' } },
    extendInfo: { CFBundleIconName: 'Icon', LSMinimumSystemVersion: '12.0', LSUIElement: false, NSHumanReadableCopyright: 'Based on dsh-pet, Copyright 2026 PC2005-cloud (MIT).' },
  });
  const app = join(paths[0], productName + '.app');
  // Ship the compiled Icon Composer catalog so builds on earlier macOS versions retain the same icon.
  await cp(join(root, 'packaging/macos/Assets.car'), join(app, 'Contents/Resources/Assets.car'));
  await copyElectronLicenses(paths[0], join(app, 'Contents/Resources/app'));
  execFileSync('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' });
  const imageRoot = join(root, 'build', 'dmg-' + arch);
  await rm(imageRoot, { recursive: true, force: true });
  await mkdir(imageRoot, { recursive: true });
  await cp(app, join(imageRoot, productName + '.app'), { recursive: true, verbatimSymlinks: true });
  await cp(join(root, 'packaging/安装说明.txt'), join(imageRoot, '安装说明.txt'));
  await cp(join(root, 'ASSET_LICENSE.md'), join(imageRoot, 'ASSET_LICENSE.md'));
  await cp(join(root, 'RELEASE_CHECKLIST.md'), join(imageRoot, 'RELEASE_CHECKLIST.md'));
  await symlink('/Applications', join(imageRoot, 'Applications'));
  const dmg = join(root, 'dist', `${releaseName}-${version}-mac-${arch}.dmg`);
  execFileSync('/usr/bin/hdiutil', ['create', '-volname', `${productName} ${version} ${arch}`, '-srcfolder', imageRoot, '-ov', '-format', 'UDZO', dmg], { stdio: 'inherit' });
  const hash = execFileSync('/usr/bin/shasum', ['-a', '256', dmg], { encoding: 'utf8' });
  await writeFile(dmg + '.sha256', hash.replace(dmg, dmg.split('/').pop()));
  await rm(imageRoot, { recursive: true, force: true });
  console.log('Created:', dmg);
}
