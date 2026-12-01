import { readFile, writeFile, mkdir, copyFile, rename, unlink, stat, open } from 'node:fs/promises';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { EVENT_STATES } from './state.mjs';
import packagedHooks from './packaged-hooks.cjs';
import hookConfig from './hook-config.cjs';
const destination = resolve(process.env.CODEX_HOME || resolve(homedir(), '.codex'), 'hooks.json');
const script = fileURLToPath(new URL('./hook.mjs', import.meta.url));
const bundled = process.env.CODEX_PET_BUNDLED_HOOK === '1';
if (bundled && (script.startsWith('/Volumes/') || script.includes('/AppTranslocation/'))) {
  throw new Error('请先将 DSWhale 拖入应用程序文件夹，从那里启动后再安装任务联动。');
}
const command = packagedHooks.hookCommand({ script, bundled });
await mkdir(resolve(destination, '..'), { recursive: true });
const lockPath = destination + '.codex-pet-install.lock';
let lock;
try { lock = await open(lockPath, 'wx', 0o600); }
catch (error) { if (error.code === 'EEXIST') throw new Error('另一个桌宠联动安装正在进行，请稍后重试。'); throw error; }
const temporary = destination + '.tmp-' + randomUUID();
try {
  let original = null, mode = 0o600;
  try { original = await readFile(destination, 'utf8'); mode = (await stat(destination)).mode & 0o777; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const current = original === null ? {} : JSON.parse(original);
  const updated = hookConfig.synchronizePetHooks(current, command, Object.keys(EVENT_STATES));
  if (JSON.stringify(current) === JSON.stringify(updated)) {
    console.log('桌宠任务联动已安装，无需重复添加。');
  } else {
    const backup = destination + '.backup-' + Date.now() + '-' + randomUUID();
    if (original !== null) await copyFile(destination, backup);
    await writeFile(temporary, JSON.stringify(updated, null, 2) + '\n', { mode, flag: 'wx' });
    let latest = null;
    try { latest = await readFile(destination, 'utf8'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (latest !== original) throw new Error('hooks 配置刚刚被其他程序修改，请重新安装联动。');
    await rename(temporary, destination);
    if (original !== null) console.log(`备份：${backup}`);
    console.log(`已整理 ${destination}，每种事件保留一条桌宠联动。请在 Codex CLI 的 /hooks 中检查信任状态。`);
  }
} finally {
  await unlink(temporary).catch(() => {});
  await lock.close();
  await unlink(lockPath);
}
