const { accessSync, constants } = require('node:fs');
const { homedir } = require('node:os');
const { posix, win32 } = require('node:path');

function isExecutable(file) {
  try { accessSync(file, constants.X_OK); return true; } catch { return false; }
}

function findWindowsCli(env, arch, executable) {
  const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path');
  const dirs = (env[pathKey] || '').split(';').map(dir => dir.replace(/^"(.*)"$/, '$1'));
  if (env.LOCALAPPDATA) dirs.push(win32.join(env.LOCALAPPDATA, 'Programs', 'OpenAI', 'Codex', 'bin'));
  if (env.APPDATA) dirs.push(win32.join(env.APPDATA, 'npm'));
  const triple = arch === 'arm64' ? 'aarch64-pc-windows-msvc' : 'x86_64-pc-windows-msvc';
  for (const dir of new Set(dirs.filter(dir => /^(?:[a-z]:[\\/]|\\\\)/i.test(dir)))) {
    const binary = win32.join(dir, 'codex.exe');
    if (executable(binary)) return binary;
    // Global npm puts codex.cmd on PATH. Spawn the native executable directly.
    if (!executable(win32.join(dir, 'codex.cmd'))) continue;
    const scope = win32.join(dir, 'node_modules', '@openai');
    const primary = win32.join(scope, 'codex');
    const optional = 'codex-win32-' + arch;
    for (const root of [win32.join(primary, 'node_modules', '@openai', optional), win32.join(scope, optional), primary]) {
      for (const layout of ['bin', 'codex']) {
        const native = win32.join(root, 'vendor', triple, layout, 'codex.exe');
        if (executable(native)) return native;
      }
    }
  }
  return null;
}

// GUI launches may have a minimal PATH.
function resolveCodexExecutable({ env = process.env, home = homedir(), platform = process.platform, arch = process.arch,
  applicationDirs = ['/Applications', posix.join(home, 'Applications')], executable = isExecutable } = {}) {
  if (env.CODEX_PET_CODEX_PATH) {
    const override = env.CODEX_PET_CODEX_PATH;
    if (platform === 'win32' && (!/^(?:[a-z]:[\\/]|\\\\)/i.test(override) || !/\.exe$/i.test(override))) {
      throw new Error('CODEX_PET_CODEX_PATH 需要指向 codex.exe 的绝对路径');
    }
    return override;
  }
  if (platform === 'win32') return findWindowsCli(env, arch, executable);
  const { join, delimiter } = posix;
  const layouts = ['codex-cli/CodexCLI.app/Contents/MacOS/codex', 'codex'];
  for (const dir of applicationDirs) {
    for (const app of ['Codex.app', 'ChatGPT.app']) {
      for (const layout of layouts) {
        const candidate = join(dir, app, 'Contents/Resources', layout);
        if (executable(candidate)) return candidate;
      }
    }
  }
  const dirs = [...(env.PATH || '').split(delimiter).filter(Boolean), '/opt/homebrew/bin', '/usr/local/bin', join(home, '.local/bin'), join(home, '.npm-global/bin')];
  for (const dir of new Set(dirs)) {
    const candidate = join(dir, 'codex');
    if (executable(candidate)) return candidate;
  }
  return 'codex';
}
module.exports = { resolveCodexExecutable };
