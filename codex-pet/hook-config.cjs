const { posix, win32 } = require('node:path');

// Older installs used the Codex Pet name in both the bundle and the executable.
const appNames = ['DSWhale', 'Codex Pet'];

// A Windows hook may be launched from either cmd /C or PowerShell -Command.
// Keep normal paths readable in /hooks. Spell expansion characters as chars
// so neither the outer shell nor the inner PowerShell can interpolate them.
const systemShellSuffix = '\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
const shellFlags = ' -NoLogo -NoProfile -NonInteractive -Command ';
const plainSystemRoot = /^[a-z]:\\[a-z0-9_.\\-]+$/i;
function windowsPathLiteral(path) {
  if (typeof path !== 'string' || /["\x00-\x1f]/.test(path)) throw new Error('无效的 Windows 路径');
  const text = path.replaceAll("'", "''").replace(/[$%`!\u2018-\u201f]/g, ch => "'+[char]" + ch.charCodeAt(0) + "+'");
  return "('" + text + "')";
}
function windowsHookCommand({ executable, script, eventsDir, bundled, systemRoot = process.env.SystemRoot || 'C:\\Windows' }) {
  const setup = bundled ? "[Environment]::SetEnvironmentVariable('ELECTRON_RUN_AS_NODE','1'); " +
    "[Environment]::SetEnvironmentVariable('CODEX_PET_EVENTS_DIR'," + windowsPathLiteral(eventsDir) + '); ' : '';
  // The pipeline makes PowerShell wait for the GUI-subsystem Electron executable.
  const command = setup + '& ' + windowsPathLiteral(executable) + ' ' + windowsPathLiteral(script) + ' | Out-Null';
  // An absolute shell prevents cmd from finding a namesake in the project cwd.
  // For an unusual Windows directory that needs quoting, use the native Codex
  // PowerShell host directly; cmd and PowerShell have incompatible invocation syntax there.
  if (!plainSystemRoot.test(systemRoot)) return command;
  return systemRoot + systemShellSuffix + shellFlags + '"' + command + '"';
}
function isWindowsPetHook(command) {
  const suffixAt = command.indexOf(systemShellSuffix + shellFlags);
  // An empty systemRoot regenerates the direct PowerShell command form.
  const systemRoot = suffixAt < 0 ? '' : command.slice(0, suffixAt);
  // Decode our restricted path literal grammar, then require an exact round trip
  // of the entire command before removing anything from an existing config.
  const pathPattern = /\(('(?:[^']|'')*'(?:\+\[char\]\d+\+'(?:[^']|'')*')*)\)/g;
  const paths = Array.from(command.matchAll(pathPattern), ([, literal]) =>
    Array.from(literal.matchAll(/'((?:[^']|'')*)'|\[char\](\d+)/g), ([, chunk, code]) =>
      code === undefined ? chunk.replaceAll("''", "'") : String.fromCharCode(Number(code))).join(''));
  const bundled = paths.length === 3;
  if (!bundled && paths.length !== 2) return false;
  const [executable, script] = paths.slice(-2);
  if (bundled) {
    if (!appNames.some(name => win32.basename(executable) === name + '.exe') ||
        script !== win32.join(win32.dirname(executable), 'resources', 'app', 'codex-pet', 'hook.mjs')) return false;
  } else if (win32.basename(executable).toLowerCase() !== 'node.exe' || !/[\\/]codex-pet[\\/]hook\.mjs$/i.test(script)) return false;
  try { return command === windowsHookCommand({ executable, script, eventsDir: paths[0], bundled, systemRoot }); }
  catch { return false; }
}

// Recognize only the shell command shapes emitted by our installers; never execute them.
function words(command) {
  if (typeof command !== 'string') return null;
  const out = []; let word = '', quoted = false, started = false;
  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (ch === "'") { quoted = !quoted; started = true; }
    else if (!quoted && ch === '\\' && command[i + 1] === "'") { word += "'"; i++; started = true; }
    else if (!quoted && /\s/.test(ch)) { if (started) out.push(word); word = ''; started = false; }
    else { if (!quoted && /[;&|<>`$()"\\]/.test(ch)) return null; word += ch; started = true; }
  }
  if (quoted) return null;
  if (started) out.push(word);
  return out;
}
function isPetHook(hook) {
  if (hook?.type !== 'command' || typeof hook.command !== 'string') return false;
  if (hook.command.includes(systemShellSuffix + shellFlags) || hook.command.startsWith('[Environment]::') || hook.command.startsWith('& (')) {
    return isWindowsPetHook(hook.command);
  }
  const parts = words(hook.command);
  if (!parts) return false;
  if (parts.length === 2) return /(?:^|\/)node(?:\.exe)?$/.test(parts[0]) && /\/codex-pet\/hook\.mjs$/.test(parts[1]);
  if (parts.length !== 4 || parts[0] !== 'ELECTRON_RUN_AS_NODE=1' || !parts[1].startsWith('CODEX_PET_EVENTS_DIR=')) return false;
  const name = posix.basename(parts[2]);
  const suffix = '/Contents/MacOS/' + name;
  return appNames.includes(name) && parts[2].endsWith('/' + name + '.app' + suffix) &&
    parts[3] === parts[2].slice(0, -suffix.length) + '/Contents/Resources/app/codex-pet/hook.mjs';
}
function effectiveCommand(hook, platform = process.platform) {
  return platform === 'win32' ? (hook.commandWindows ?? hook.command_windows ?? hook.command) : hook.command;
}
function synchronizePetHooks(current, command, events, platform = process.platform) {
  const result = structuredClone(current);
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('Invalid hooks configuration');
  result.hooks ||= {};
  for (const event of events) {
    const groups = result.hooks[event] || [];
    if (!Array.isArray(groups)) throw new Error('Invalid hook groups: ' + event);
    // Preserve an existing exact entry (including its metadata) to avoid changing trust.
    let keep;
    for (const group of groups) {
      const exact = group.hooks?.find(h => h.type === 'command' && effectiveCommand(h, platform) === command);
      if (exact && (!keep || (group.enabled !== false && exact.enabled !== false && (!group.matcher || group.matcher === '*')))) {
        keep = { group, hook: exact };
        if (group.enabled !== false && exact.enabled !== false && (!group.matcher || group.matcher === '*')) break;
      }
    }
    let retained = false;
    const cleaned = [];
    for (const group of groups) {
      if (!Array.isArray(group.hooks)) { cleaned.push(group); continue; }
      const hooks = group.hooks.filter(hook => {
        if (keep?.group === group && keep.hook === hook && !retained) { retained = true; return true; }
        // Our installer only writes single-command handlers. A cross-platform
        // entry may contain an unrelated command for another OS.
        if (hook.commandWindows != null || hook.command_windows != null) return true;
        return !(hook.type === 'command' && hook.command === command) && !isPetHook(hook);
      });
      if (hooks.length === group.hooks.length) cleaned.push(group);
      else if (hooks.length) cleaned.push({ ...group, hooks });
    }
    if (!retained) cleaned.push({ hooks: [{ type: 'command', command, timeout: 3 }] });
    result.hooks[event] = cleaned;
  }
  return result;
}
module.exports = { effectiveCommand, isPetHook, synchronizePetHooks, windowsHookCommand };
