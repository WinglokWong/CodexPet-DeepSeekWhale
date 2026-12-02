const { accessSync, constants } = require('node:fs');
const { homedir } = require('node:os');
const { posix } = require('node:path');
const windows = require('./windows-codex.cjs');

function isExecutable(file) {
  try { accessSync(file, constants.X_OK); return true; } catch { return false; }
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
  if (platform === 'win32') return windows.findLocalCli(env, arch, home, executable);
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
let preferred = null;
let resolveWindows = windows.createWindowsResolver();

function setPreferredCodexPath(file) {
  preferred = file || null;
  resolveWindows = windows.createWindowsResolver();
}

async function resolveCodexExecutableAsync(options) {
  if ((options?.platform || process.platform) !== 'win32') return resolveCodexExecutable(options);
  return options ? windows.discoverWindowsCodex(preferred, options) : resolveWindows(preferred);
}

module.exports = {
  resolveCodexExecutable, resolveCodexExecutableAsync, setPreferredCodexPath,
  resolveWindowsCodexSelection: windows.resolveWindowsCodexSelection,
  verifyWindowsCodexCli: windows.verifyWindowsCodexCli,
};
