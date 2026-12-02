const { execFile } = require('node:child_process');
const { open, readdir, stat } = require('node:fs/promises');
const { homedir } = require('node:os');
const { win32: path } = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const fullPath = file => typeof file === 'string' && /^(?:[a-z]:[\\/]|\\\\[^\\]+\\[^\\]+)/i.test(file);
const localPath = file => typeof file === 'string' && /^[a-z]:[\\/]/i.test(file);
const cliName = file => /^codex(?:-(?:x86_64|aarch64)-pc-windows-msvc)?\.exe$/i.test(path.basename(file));
const desktopApp = file => /^(?:codex|chatgpt)\.exe$/i.test(path.basename(file));
const isFile = file => stat(file).then(info => info.isFile(), () => false);

function* localCliDirectories(env, home) {
  const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path');
  const dirs = (env[pathKey] || '').split(';').map(dir => dir.trim().replace(/^"(.*)"$/, '$1'));
  const appAliases = env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Microsoft', 'WindowsApps');
  if (env.CODEX_INSTALL_DIR) dirs.push(env.CODEX_INSTALL_DIR);
  if (env.LOCALAPPDATA) dirs.push(path.join(env.LOCALAPPDATA, 'Programs', 'OpenAI', 'Codex', 'bin'));
  const codexHome = env.CODEX_HOME || path.join(env.USERPROFILE || home, '.codex');
  const current = path.join(codexHome, 'packages', 'standalone', 'current');
  dirs.push(path.join(current, 'bin'), current);
  if (env.APPDATA) dirs.push(path.join(env.APPDATA, 'npm'));
  const seen = new Set();
  for (const dir of dirs.filter(localPath)) {
    const key = path.normalize(dir).toLowerCase();
    // Skip network paths and the WindowsApps alias as routine GUI discovery.
    if (seen.has(key) || (appAliases && key === appAliases.toLowerCase())) continue;
    seen.add(key);
    yield dir;
  }
}

function* npmBinaries(dir, arch) {
  const triple = arch === 'arm64' ? 'aarch64-pc-windows-msvc' : 'x86_64-pc-windows-msvc';
  const scope = path.join(dir, 'node_modules', '@openai');
  const primary = path.join(scope, 'codex');
  const optional = 'codex-win32-' + arch;
  for (const base of [path.join(primary, 'node_modules', '@openai', optional), path.join(scope, optional), primary]) {
    for (const layout of ['bin', 'codex']) yield path.join(base, 'vendor', triple, layout, 'codex.exe');
  }
}

function findLocalCli(env, arch, home, executable) {
  for (const dir of localCliDirectories(env, home)) {
    const native = path.join(dir, 'codex.exe');
    if (executable(native)) return native;
    if (executable(path.join(dir, 'codex.cmd'))) {
      for (const file of npmBinaries(dir, arch)) if (executable(file)) return file;
    }
  }
  return null;
}

// On Windows the GUI and CLI can both be called Codex.exe. Inspect the PE
// subsystem before running --version so discovery never opens the GUI.
async function isConsoleExecutable(file) {
  let handle;
  try {
    handle = await open(file, 'r');
    const dos = Buffer.alloc(64);
    if ((await handle.read(dos, 0, dos.length, 0)).bytesRead !== dos.length || dos.readUInt16LE(0) !== 0x5a4d) return false;
    const offset = dos.readUInt32LE(60);
    if (offset < dos.length || offset > 1024 * 1024) return false;
    const pe = Buffer.alloc(94);
    if ((await handle.read(pe, 0, pe.length, offset)).bytesRead !== pe.length) return false;
    return pe.readUInt32LE(0) === 0x4550 && [0x10b, 0x20b].includes(pe.readUInt16LE(24)) && pe.readUInt16LE(92) === 3;
  } catch { return false; }
  finally { if (handle) await handle.close(); }
}

async function verifyWindowsCodexCli(file) {
  if (!fullPath(file) || !/\.exe$/i.test(file) || !await isConsoleExecutable(file)) return false;
  try {
    const { stdout } = await run(file, ['--version'], { cwd: homedir(), timeout: 3000, windowsHide: true, maxBuffer: 16384 });
    return /^codex-cli\s+\d+\.\d+\.\d+\S*$/m.test(stdout.trim());
  } catch { return false; }
}

function bundledCliCandidates(appDir) {
  return ['codex.exe', 'codex-cli/bin/codex.exe', 'bin/codex.exe'].map(name => path.join(appDir, 'resources', name));
}

async function shellQuery(env, command, extraEnv = {}) {
  if (!fullPath(env.SystemRoot)) return null;
  const ps = path.join(env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const utf8 = '[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false); ';
  try {
    const { stdout } = await run(ps, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', utf8 + command], {
      env: { ...env, ...extraEnv }, cwd: env.SystemRoot, timeout: 6000, windowsHide: true, maxBuffer: 65536,
    });
    return JSON.parse(stdout.replace(/^\uFEFF/, ''));
  } catch { return null; }
}

// Query only this user's installed app registrations and named running desktop
// apps. InstallLocation remains valid on secondary drives and across updates.
async function registeredLocations(env) {
  const result = await shellQuery(env, [
    "$apps = @(Get-AppxPackage -Name 'OpenAI.*' -ErrorAction SilentlyContinue | Where-Object { $_.Name -in @('OpenAI.Codex','OpenAI.CodexBeta','OpenAI.ChatGPT-Desktop') } | Select-Object -ExpandProperty InstallLocation)",
    "$session = [Diagnostics.Process]::GetCurrentProcess().SessionId",
    "$running = @(Get-Process -Name Codex,ChatGPT -ErrorAction SilentlyContinue | Where-Object { $_.SessionId -eq $session } | Select-Object -ExpandProperty Path -ErrorAction SilentlyContinue)",
    "@{ apps=$apps; running=$running; desktops=@([Environment]::GetFolderPath('DesktopDirectory'),[Environment]::GetFolderPath('CommonDesktopDirectory')) } | ConvertTo-Json -Compress",
  ].join('; '));
  return result || {};
}

async function readShortcut(file, env) {
  if (process.versions.electron && !process.env.ELECTRON_RUN_AS_NODE) {
    try {
      const link = require('electron').shell.readShortcutLink(file);
      if (link.appUserModelId || link.target) return link;
    } catch { /* Some shell links expose their target only through Shell.Application. */ }
  }
  // The path is data, never PowerShell syntax. No shortcut or its arguments run.
  return shellQuery(env, [
    '$file = $env:DSWHALE_SHORTCUT_FILE',
    '$link = (New-Object -ComObject WScript.Shell).CreateShortcut($file)',
    '$item = (New-Object -ComObject Shell.Application).Namespace([IO.Path]::GetDirectoryName($file)).ParseName([IO.Path]::GetFileName($file))',
    "@{target=$link.TargetPath; args=$link.Arguments; appUserModelId=$item.ExtendedProperty('System.AppUserModel.ID'); parsingPath=$item.ExtendedProperty('System.Link.TargetParsingPath')} | ConvertTo-Json -Compress",
  ].join('; '), { DSWHALE_SHORTCUT_FILE: file });
}

function linkedPackage(link) {
  const family = /^(?:shell:AppsFolder\\)?(OpenAI\.(?:Codex(?:Beta)?|ChatGPT-Desktop))_2p2nqsd0c76g0![\w.-]+$/i;
  const values = [link.appUserModelId, link.parsingPath, link.target];
  if (!link.target || path.basename(link.target).toLowerCase() === 'explorer.exe') values.push(link.args);
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const match = family.exec(value.trim().replace(/^"(.*)"$/, '$1'));
    if (match) return match[1];
  }
  return null;
}

async function resolveWindowsCodexSelection(file, { env = process.env, verify = verifyWindowsCodexCli, shortcut = readShortcut,
  exists = isFile, locations = registeredLocations, automatic = false } = {}) {
  const validPath = automatic ? localPath : fullPath;
  if (!validPath(file) || !await exists(file)) return null;
  const fromLink = /\.lnk$/i.test(file);
  let packageName;
  if (fromLink) {
    const link = await shortcut(file, env);
    if (!link) return null;
    file = link.target;
    packageName = linkedPackage(link);
  }
  if (validPath(file) && /\.exe$/i.test(file)) {
    if ((cliName(file) || (!automatic && !fromLink && !desktopApp(file))) && await verify(file)) return file;
    if (desktopApp(file)) {
      for (const candidate of bundledCliCandidates(path.dirname(file))) if (await verify(candidate)) return candidate;
    }
  }
  if (packageName) {
    const { apps = [] } = await locations(env);
    for (const dir of apps.filter(localPath)) {
      if (path.basename(dir).split('_')[0].toLowerCase() !== packageName.toLowerCase()) continue;
      for (const candidate of bundledCliCandidates(path.join(dir, 'app'))) if (await verify(candidate)) return candidate;
    }
  }
  return null;
}

async function relocatedBinaries(localData) {
  if (!localPath(localData)) return [];
  const bin = path.join(localData, 'OpenAI', 'Codex', 'bin');
  const entries = await readdir(bin, { withFileTypes: true }).catch(() => []);
  // Desktop copies the CLI and its siblings into 16-hex content directories.
  // Prefer the newest installed copy, skipping incomplete .staging-* trees.
  const dirs = entries.filter(entry => entry.isDirectory() && /^[\da-f]{16}$/i.test(entry.name));
  const dated = await Promise.all(dirs.map(async dir => {
    const root = path.join(bin, dir.name);
    const info = await stat(root).catch(() => null);
    return { root, time: info?.mtimeMs || 0 };
  }));
  dated.sort((a, b) => b.time - a.time);
  return [path.join(bin, 'codex.exe'), ...dated.slice(0, 8).map(dir => path.join(dir.root, 'codex.exe'))];
}

async function discoverWindowsCodex(preferred, options = {}) {
  const { env = process.env, home = homedir(), arch = process.arch, verify = verifyWindowsCodexCli,
    locations = registeredLocations, relocated = relocatedBinaries, exists = isFile, shortcut = readShortcut } = options;
  const tested = new Set();
  async function verified(file) {
    if (!fullPath(file)) return false;
    const key = path.normalize(file).toLowerCase();
    if (tested.has(key)) return false;
    tested.add(key);
    return verify(file);
  }
  let registrations;
  const queryLocations = () => registrations ||= locations(env);
  const selection = (file, automatic = false) => resolveWindowsCodexSelection(file,
    { env, verify: verified, shortcut, exists, locations: queryLocations, automatic });
  for (const override of [preferred, env.CODEX_PET_CODEX_PATH]) {
    if (override) {
      const result = await selection(override);
      if (result) return result;
    }
  }
  for (const dir of localCliDirectories(env, home)) {
    const native = path.join(dir, 'codex.exe');
    if (await verified(native)) return native;
    if (await exists(path.join(dir, 'codex.cmd'))) {
      for (const file of npmBinaries(dir, arch)) if (await verified(file)) return file;
    }
  }
  for (const file of await relocated(env.LOCALAPPDATA)) if (await verified(file)) return file;

  const visitedDesktops = new Set();
  async function desktopFiles(dirs) {
    for (const dir of dirs.filter(localPath)) {
      const key = path.normalize(dir).toLowerCase();
      if (visitedDesktops.has(key)) continue;
      visitedDesktops.add(key);
      for (const name of ['Codex.exe', 'ChatGPT.exe', 'Codex.lnk', 'ChatGPT.lnk']) {
        const result = await selection(path.join(dir, name), true);
        if (result) return result;
      }
    }
    return null;
  }
  const desktops = options.desktopPaths || [env.USERPROFILE || home, env.OneDrive, env.PUBLIC]
    .filter(fullPath).map(root => path.join(root, 'Desktop'));
  const fromDesktop = await desktopFiles(desktops);
  if (fromDesktop) return fromDesktop;
  const { desktops: redirected = [], apps = [], running = [] } = await queryLocations();
  const fromRedirected = await desktopFiles(redirected);
  if (fromRedirected) return fromRedirected;
  for (const dir of apps.filter(localPath)) {
    for (const candidate of bundledCliCandidates(path.join(dir, 'app'))) if (await verified(candidate)) return candidate;
  }
  for (const exe of running.filter(localPath)) {
    const result = await selection(exe, true);
    if (result) return result;
  }
  return null;
}

// Only cache runtime lookups. A vanished/versioned binary is rediscovered on
// the next request, and misses expire so installing Codex never needs a restart.
function createWindowsResolver(discover = discoverWindowsCodex, exists = isFile, now = Date.now) {
  let cache, pending;
  return async function resolve(preferred) {
    const last = cache;
    if (last && last.preferred === preferred && last.until > now() && (!last.file || await exists(last.file))) return last.file;
    if (pending && pending.preferred === preferred) return pending.promise;
    const request = { preferred };
    pending = request;
    request.promise = discover(preferred).then(file => {
      if (pending === request) cache = { preferred, file, until: now() + (file ? 60000 : 5000) };
      return file;
    }).finally(() => { if (pending === request) pending = null; });
    return request.promise;
  };
}

module.exports = { findLocalCli, verifyWindowsCodexCli, resolveWindowsCodexSelection, discoverWindowsCodex, createWindowsResolver };
