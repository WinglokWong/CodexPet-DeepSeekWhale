const { execFile } = require('node:child_process');
const { join } = require('node:path');
const { homedir } = require('node:os');
const { readFile, stat } = require('node:fs/promises');
const { effectiveCommand, windowsHookCommand } = require('./hook-config.cjs');
const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
function hookCommand({ executable = process.execPath, script = join(__dirname, 'hook.mjs'), eventsDir = process.env.CODEX_PET_EVENTS_DIR, bundled = true, platform = process.platform, systemRoot } = {}) {
  if (platform === 'win32') return windowsHookCommand({ executable, script, eventsDir, bundled, systemRoot });
  const prefix = bundled ? `ELECTRON_RUN_AS_NODE=1 CODEX_PET_EVENTS_DIR=${quote(eventsDir)} ` : '';
  return `${prefix}${quote(executable)} ${quote(script)}`;
}
async function packagedHooksInstalled(options = {}) {
  try {
    const command = hookCommand(options);
    const home = options.codexHome || process.env.CODEX_HOME || join(homedir(), '.codex');
    const config = JSON.parse(await readFile(join(home, 'hooks.json'), 'utf8'));
    const { EVENT_STATES } = await import('./state.mjs');
    return Object.keys(EVENT_STATES).every(event => Array.isArray(config.hooks?.[event]) &&
      config.hooks[event].some(group => group.enabled !== false && (!group.matcher || group.matcher === '*') &&
        Array.isArray(group.hooks) && group.hooks.some(hook => hook.type === 'command' && hook.enabled !== false && effectiveCommand(hook, options.platform) === command)));
  } catch { return false; }
}
function windowsSourcePath(path) {
  if (typeof path !== 'string') return null;
  // Rust may serialize a canonical DOS/UNC path with a verbatim prefix.
  // Keep component case for case-sensitive directories. Exclude relative
  // paths and names with differing Win32 versus verbatim semantics.
  let pathName = path.replaceAll('/', '\\');
  if (pathName.startsWith('\\\\?\\UNC\\')) pathName = '\\\\' + pathName.slice(8);
  else if (pathName.startsWith('\\\\?\\')) pathName = pathName.slice(4);
  const drive = /^[a-z]:\\/i.test(pathName);
  if (!drive && !/^\\\\[^\\?.][^\\]*\\[^\\]+\\/.test(pathName)) return null;
  const parts = pathName.slice(drive ? 3 : 2).split('\\');
  if (parts.some(part => !part || /[. ]$|[:<>*"|?]/.test(part) || /^(?:aux|con|prn|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part))) return null;
  return drive ? pathName[0].toUpperCase() + pathName.slice(1) : pathName;
}
function allHooksTrusted(result, command, events, sourcePath, platform = process.platform) {
  const entries = result?.data;
  if (!Array.isArray(entries) || entries.length !== 1 || entries[0].errors?.length) return false;
  const hooks = entries[0].hooks;
  if (!Array.isArray(hooks)) return false;
  const windowsSource = platform === 'win32' ? windowsSourcePath(sourcePath) : null;
  return events.every(event => hooks.some(hook => hook.eventName === event[0].toLowerCase() + event.slice(1) &&
    hook.handlerType === 'command' && hook.command === command &&
    (hook.sourcePath === sourcePath || (windowsSource !== null && windowsSourcePath(hook.sourcePath) === windowsSource)) &&
    hook.enabled === true && hook.trustStatus === 'trusted' && (!hook.matcher || hook.matcher === '*')));
}
async function packagedHooksTrusted(options = {}) {
  try {
    if (!await packagedHooksInstalled(options)) return false;
    const { EVENT_STATES } = await import('./state.mjs');
    const { requestCodex } = require('./codex-rpc.cjs');
    const result = await requestCodex('hooks/list', { cwds: [homedir()] });
    const source = join(options.codexHome || process.env.CODEX_HOME || join(homedir(), '.codex'), 'hooks.json');
    return allHooksTrusted(result, hookCommand(options), Object.keys(EVENT_STATES), source, options.platform);
  } catch { return false; }
}
function installPackagedHooks() {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [join(__dirname, 'install-hooks.mjs')], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', CODEX_PET_BUNDLED_HOOK: '1' },
      timeout: 15000,
      windowsHide: true,
    }, (error, stdout, stderr) => error ? reject(new Error(stderr || error.message)) : resolve(stdout.trim()));
  });
}
module.exports = { installPackagedHooks, hookCommand, packagedHooksInstalled, packagedHooksTrusted, allHooksTrusted };

// File changes invalidate trust before a menu can reuse it. Do not read account secrets.
const trustListeners = new Set();
const trustCache = require('./trust-cache.cjs').createTrustCache({
  fingerprint: async () => {
    const home = process.env.CODEX_HOME || join(homedir(), '.codex');
    const files = [join(home, 'hooks.json'), join(home, 'config.toml'), join(__dirname, 'hook.mjs')];
    return JSON.stringify(await Promise.all(files.map(async file => {
      try { const s = await stat(file, { bigint: true }); return [file, String(s.ino), String(s.size), String(s.mtimeNs), String(s.ctimeNs)]; }
      catch (error) { if (error.code === 'ENOENT') return [file, 'missing']; throw error; }
    })));
  },
  query: () => packagedHooksTrusted(),
  onChange: () => { for (const listener of trustListeners) listener(); },
});
module.exports.getCachedHooksTrust = () => trustCache.get();
module.exports.onHooksTrustChanged = listener => { trustListeners.add(listener); return () => trustListeners.delete(listener); };
