const PetI18n = require('./i18n.js');

// Both native menus use this controller. Only the system file dialog supplies
// paths; the renderer never gets an IPC method that accepts an executable.
function createCodexPathMenu({ dialog, desktopDirectory, resolver, readPreferences, writePreferences, refreshTray }) {
  const saved = readPreferences().codexCliPath;
  resolver.setPreferredCodexPath(typeof saved === 'string' ? saved : null);
  const translate = label => PetI18n.translate(label, readPreferences().locale);
  let busy = false;

  function save(executable) {
    // Other settings might have changed while the file dialog was open.
    const preferences = readPreferences();
    if (executable) preferences.codexCliPath = executable;
    else delete preferences.codexCliPath;
    writePreferences(preferences);
    resolver.setPreferredCodexPath(executable);
    refreshTray();
  }

  async function showPath(win, title) {
    const executable = await resolver.resolveCodexExecutableAsync();
    await dialog.showMessageBox(win, {
      type: 'info',
      message: translate(title),
      detail: executable || translate('在“Codex CLI 路径”中选择 Codex 程序或快捷方式'),
    });
  }

  async function choose(win) {
    const result = await dialog.showOpenDialog(win, {
      title: translate('选择 Codex 程序或快捷方式…'),
      defaultPath: desktopDirectory,
      properties: ['openFile'],
      filters: [{ name: translate('Windows 程序和快捷方式'), extensions: ['exe', 'lnk'] }],
    });
    if (result.canceled || !result.filePaths.length) return;
    const executable = await resolver.resolveWindowsCodexSelection(result.filePaths[0]);
    if (!executable) {
      await dialog.showMessageBox(win, {
        type: 'warning',
        message: translate('未在所选位置找到可用的 Codex CLI'),
        detail: translate('请选择 Codex 桌面程序、它的快捷方式或原生 codex.exe。'),
      });
      return;
    }
    save(executable);
    await dialog.showMessageBox(win, { type: 'info', message: translate('已保存 Codex CLI 路径'), detail: executable });
  }

  return function menuFor(win) {
    // Tray and pet clicks can arrive while a dialog or a validation is pending.
    const click = action => async () => {
      if (busy || win.isDestroyed()) return;
      busy = true;
      try {
        await action(win);
      } catch (error) {
        if (!win.isDestroyed()) {
          await dialog.showMessageBox(win, { type: 'error', message: translate('无法设置或读取 Codex 路径'), detail: error.message });
        }
      } finally {
        busy = false;
      }
    };
    return {
      id: 'codex-cli-path',
      label: translate('Codex CLI 路径'),
      submenu: [
        { label: translate('选择 Codex 程序或快捷方式…'), click: click(choose) },
        { label: translate('查看当前路径…'), click: click(win => showPath(win, 'Codex 路径')) },
        {
          label: translate('恢复自动查找'),
          enabled: !!readPreferences().codexCliPath,
          click: click(async win => {
            save(null);
            await showPath(win, '已恢复自动查找');
          }),
        },
      ],
    };
  };
}

module.exports = { createCodexPathMenu };
