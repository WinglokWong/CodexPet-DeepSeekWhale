const { existsSync, mkdirSync, renameSync, unlinkSync, writeFileSync } = require('node:fs');
const { homedir } = require('node:os');
const { dirname, join, resolve } = require('node:path');

const LABEL = 'local.codex-pet.autostart';
const xml = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

function createAutostart({ root, node, electron, home = homedir(), platform = process.platform, packaged = false, dataDir, app }) {
  const entry = resolve(root, 'codex-pet/start.mjs');
  if (platform === 'win32') {
    const name = packaged ? 'DSWhale' : 'DSWhale (Source)';
    const path = packaged ? electron : node;
    const args = packaged ? [] : [entry, electron];
    function enabled() {
      // Electron parses this lookup path as a command line. Quote the executable
      // for lookup, and pass raw arguments when writing so Electron can quote them.
      const { launchItems } = app.getLoginItemSettings({ path: '"' + path + '"', args });
      return launchItems.some(item => item.scope === 'user' && item.name === name && item.enabled &&
        item.args.length === args.length && args.every((arg, i) => item.args[i] === arg));
    }
    return {
      enabled,
      setEnabled(openAtLogin) {
        app.setLoginItemSettings({ name, path, args, openAtLogin });
        return enabled();
      },
    };
  }
  const file = join(home, 'Library', 'LaunchAgents', LABEL + '.plist');
  const state = dataDir || resolve(root, '.pet-state');
  const args = packaged ? [electron] : [node, entry];
  const content = () => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${LABEL}</string>
<key>ProgramArguments</key><array>${args.map(arg => `<string>${xml(arg)}</string>`).join('')}</array>
<key>WorkingDirectory</key><string>${xml(packaged ? home : root)}</string>
<key>RunAtLoad</key><true/>
<key>LimitLoadToSessionType</key><string>Aqua</string>
<key>EnvironmentVariables</key><dict>
<key>PATH</key><string>${xml(dirname(node))}:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
<key>CODEX_PET_ELECTRON_PATH</key><string>${xml(electron)}</string>
</dict>
<key>StandardOutPath</key><string>${xml(join(state, 'autostart.log'))}</string>
<key>StandardErrorPath</key><string>${xml(join(state, 'autostart.log'))}</string>
</dict></plist>
`;
  return {
    file,
    enabled() { return platform === 'darwin' && existsSync(file); },
    setEnabled(enabled) {
      if (platform !== 'darwin') throw new Error('开机自启目前仅支持 macOS 和 Windows');
      if (!enabled) {
        try { unlinkSync(file); } catch (error) { if (error.code !== 'ENOENT') throw error; }
        return false;
      }
      for (const path of packaged ? [electron] : [node, entry, electron]) {
        if (!existsSync(path)) throw new Error('启动文件不存在：' + path);
      }
      mkdirSync(dirname(file), { recursive: true });
      mkdirSync(state, { recursive: true });
      const temporary = file + '.tmp';
      writeFileSync(temporary, content(), { mode: 0o600 });
      renameSync(temporary, file);
      return true;
    },
  };
}
module.exports = { createAutostart };
