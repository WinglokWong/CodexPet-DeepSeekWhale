import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, copyFile, lstat, writeFile, chmod } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const excluded = ['design/', 'dsh-pet/assets/screenshots/', 'dsh-pet/dsh-pet/assets/fonts/', 'dsh-pet/dsh-pet/assets/memes/'];
const allowedRoot = new Set(['README.md', 'README.ja.md', 'README.en.md', 'LICENSE', 'ASSET_LICENSE.md', 'THIRD_PARTY_NOTICES.md', 'RELEASE_CHECKLIST.md', 'package.json', 'package-lock.json', '.gitignore', 'Start Codex Pet.command', '.github/workflows/windows.yml']);
const paths = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
await mkdir(join(root, 'dist'), { recursive: true });
const output = await mkdtemp(join(root, 'dist/release-source-'));
const copied = [];
for (const relative of [...new Set(paths)].sort()) {
  if (!allowedRoot.has(relative) && !['codex-pet/', 'scripts/', 'packaging/', 'dsh-pet/', 'docs/'].some(p => relative.startsWith(p))) continue;
  if (excluded.some(p => relative.startsWith(p))) continue;
  if (relative.split('/').some(p => ['.git', '.codex', '.agents', 'node_modules', '.runtime', '.pet-state'].includes(p)) || /(?:^|\/)\.env(?:\.|$)/.test(relative)) continue;
  if (/\.(?:ttf|otf|woff2?|dmg)$/i.test(relative)) continue;
  const source = resolve(root, relative);
  let info;
  try { info = await lstat(source); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
  if (!info.isFile() || info.isSymbolicLink()) throw new Error('Unsupported release entry: ' + relative);
  const target = join(output, relative);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(source, target); await chmod(target, info.mode & 0o777);
  copied.push(relative);
}
await writeFile(join(output, 'SOURCE_MANIFEST.json'), JSON.stringify({ files: copied, excluded, status: 'candidate; see RELEASE_CHECKLIST.md' }, null, 2) + '\n');
console.log(`Created release candidate: ${output}\nFiles: ${copied.length}; no Git history included. Review RELEASE_CHECKLIST.md before publishing.`);
