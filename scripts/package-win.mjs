import { packager } from '@electron/packager';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { cp, mkdir, mkdtemp, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { copyElectronLicenses, electronVersion, productName, releaseName, root, stageApplication, windowsVersion as version } from './stage-app.mjs';

const runtimeZip = `electron-v${electronVersion}-win32-x64.zip`;
// Published in the Electron v43.3.0 release's SHASUMS256.txt.
const runtimeDigest = '18528bedc6a9b04bdc5efb7b803cbc3cb0e5ea6415d54046e23d464d89a00da9';
const archiveName = `${releaseName}-${version}-win-x64.zip`;
const instructions = 'Windows-使用说明.txt';
const output = join(root, 'dist');

async function sha256(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function verifyBundle(bundle) {
  const exe = await open(join(bundle, productName + '.exe'));
  try {
    const dos = Buffer.alloc(64);
    await exe.read(dos, 0, dos.length, 0);
    assert.equal(dos.toString('ascii', 0, 2), 'MZ', 'Missing DOS header');
    const pe = Buffer.alloc(6);
    await exe.read(pe, 0, pe.length, dos.readUInt32LE(60));
    assert.equal(pe.readUInt32LE(0), 0x4550, 'Missing PE signature');
    assert.equal(pe.readUInt16LE(4), 0x8664, 'Expected AMD64 executable');
  } finally {
    await exe.close();
  }
  const app = join(bundle, 'resources/app');
  const manifest = JSON.parse(await readFile(join(app, 'package.json'), 'utf8'));
  assert.equal(manifest.version, version);
  assert.equal(manifest.productName, productName);
  assert.equal(manifest.main, 'codex-pet/app-main.cjs');
  for (const path of [manifest.main, 'codex-pet/install-hooks.mjs', 'pet/runtime/electron-helper/shared-core.js',
    'pet/assets/config.jsonc', 'pet/assets/webm/待机呼吸休闲.webm', 'pet/assets/pic/notify-done.png',
    'packaging/codex-pet-tray.png', 'packaging/codex-pet-tray@2x.png',
    'LICENSE', 'ASSET_LICENSE.md', 'THIRD_PARTY_NOTICES.md', 'licenses/dsh-pet-MIT.txt',
    'licenses/Electron-LICENSE.txt', 'licenses/LICENSES.chromium.html']) {
    assert.ok((await stat(join(app, path))).size, 'Empty packaged file: ' + path);
  }
}

if (process.argv.length > 2) throw new Error('npm run package:win builds Windows x64; no arguments are required.');
const electronZipDir = process.env.ELECTRON_ZIP_DIR && resolve(process.env.ELECTRON_ZIP_DIR);
if (electronZipDir) {
  assert.equal(await sha256(join(electronZipDir, runtimeZip)), runtimeDigest, 'Electron ZIP checksum mismatch');
}

await mkdir(join(root, 'build'), { recursive: true });
await mkdir(output, { recursive: true });
const work = await mkdtemp(join(root, 'build/win-'));
try {
  const stage = join(work, 'app');
  await stageApplication(stage, version);
  const [packaged] = await packager({
    dir: stage, name: productName, platform: 'win32', arch: 'x64', electronVersion,
    icon: join(root, 'packaging/codex-pet.ico'),
    win32metadata: { CompanyName: 'Codex Pet contributors' },
    appCopyright: 'Copyright (c) 2026 PC2005-cloud and Codex Pet contributors',
    appVersion: version, buildVersion: version,
    out: work, tmpdir: false, prune: false, asar: false,
    electronZipDir, download: { checksums: { [runtimeZip]: runtimeDigest } },
  });
  const bundle = join(work, productName);
  await rename(packaged, bundle);
  await copyElectronLicenses(bundle, join(bundle, 'resources/app'));
  await cp(join(root, 'packaging', instructions), join(bundle, instructions));
  await verifyBundle(bundle);

  const archive = join(work, archiveName);
  if (process.platform === 'win32') {
    const powershell = join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
    const zip = [
      "$ErrorActionPreference = 'Stop'",
      'Add-Type -AssemblyName System.IO.Compression.FileSystem',
      '[IO.Compression.ZipFile]::CreateFromDirectory($env:DSWHALE_BUNDLE, $env:DSWHALE_ARCHIVE, [IO.Compression.CompressionLevel]::Optimal, $true, [Text.Encoding]::UTF8)',
    ].join('; ');
    execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', zip], {
      env: { ...process.env, DSWHALE_BUNDLE: bundle, DSWHALE_ARCHIVE: archive }, stdio: 'inherit', windowsHide: true,
    });
  } else {
    execFileSync('tar', ['--format', 'zip', '--options', 'zip:hdrcharset=UTF-8', '-cf', archive, productName], {
      cwd: work, stdio: 'inherit', env: { ...process.env, COPYFILE_DISABLE: '1' },
    });
  }
  const digest = await sha256(archive);
  await writeFile(archive + '.sha256', digest + '  ' + archiveName + '\n');
  await rename(archive, join(output, archiveName));
  await rename(archive + '.sha256', join(output, archiveName + '.sha256'));
  console.log('Created:', join(output, archiveName));
  console.log('SHA-256:', digest);
} finally {
  await rm(work, { recursive: true, force: true });
}
