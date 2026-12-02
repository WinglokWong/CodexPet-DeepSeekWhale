import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { resolveCodexExecutable } = createRequire(import.meta.url)('./codex-path.cjs');
const home = '/test-home';
function resolve(available, env = { PATH: '/usr/bin:/bin' }) {
  return resolveCodexExecutable({ platform: 'darwin', home, env, applicationDirs: ['/Applications', home + '/Applications'], executable: file => available.includes(file) });
}
test('finds the new nested CLI in either app and both installation directories with GUI PATH', () => {
  for (const dir of ['/Applications', home + '/Applications']) {
    for (const app of ['Codex.app', 'ChatGPT.app']) {
      const path = `${dir}/${app}/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex`;
      assert.equal(resolve([path]), path);
    }
  }
});
test('Windows finds an absolute native CLI in PATH or the standalone installation', () => {
  const resolveWindows = (env, available) => resolveCodexExecutable({
    platform: 'win32', arch: 'x64', env, executable: file => available.includes(file),
  });
  const pathCli = 'D:\\命令 工具\\codex.exe';
  const local = 'C:\\Users\\pet\\AppData\\Local';
  const standalone = local + '\\Programs\\OpenAI\\Codex\\bin\\codex.exe';
  assert.equal(resolveWindows({ Path: '.;"D:\\命令 工具";C:\\Other' }, [pathCli]), pathCli);
  assert.equal(resolveWindows({ LOCALAPPDATA: local }, [standalone]), standalone);
  assert.equal(resolveWindows({ CODEX_PET_CODEX_PATH: pathCli }, []), pathCli);
  assert.throws(() => resolveWindows({ CODEX_PET_CODEX_PATH: 'codex.cmd' }, []), /codex.exe/);
  assert.equal(resolveWindows({ PATH: '.;relative' }, ['codex.exe', 'relative\\codex.exe']), null);
});
test('Windows locates npm native binaries across package layouts without invoking command shims', () => {
  const appData = 'C:\\Users\\pet\\AppData\\Roaming';
  const prefix = appData + '\\npm';
  const scope = prefix + '\\node_modules\\@openai\\codex';
  for (const [arch, target] of [['x64', 'x86_64'], ['arm64', 'aarch64']]) {
    for (const [root, folder] of [[scope + '\\node_modules\\@openai\\codex-win32-' + arch, 'bin'], [scope, 'codex']]) {
      const binary = root + '\\vendor\\' + target + '-pc-windows-msvc\\' + folder + '\\codex.exe';
      const result = resolveCodexExecutable({ platform: 'win32', arch, env: { APPDATA: appData },
        executable: file => file === prefix + '\\codex.cmd' || file === binary });
      assert.equal(result, binary);
    }
  }
});
test('retains legacy layout, explicit override and CLI-only installs', () => {
  const legacy = '/Applications/Codex.app/Contents/Resources/codex';
  assert.equal(resolve([legacy]), legacy);
  assert.equal(resolve([legacy], { CODEX_PET_CODEX_PATH: '/custom/codex' }), '/custom/codex');
  for (const path of ['/opt/homebrew/bin/codex', '/usr/local/bin/codex', home + '/.local/bin/codex']) assert.equal(resolve([path]), path);
  assert.equal(resolve(['/custom/bin/codex'], { PATH: '/custom/bin' }), '/custom/bin/codex');
  assert.equal(resolve([]), 'codex');
});

const { resolveCodexExecutableAsync, resolveWindowsCodexSelection, setPreferredCodexPath } = createRequire(import.meta.url)('./codex-path.cjs');
const { createWindowsResolver } = createRequire(import.meta.url)('./windows-codex.cjs');
const settings = (files, overrides = {}) => ({
  platform: 'win32', arch: 'x64', env: { USERPROFILE: 'C:\\Users\\王' }, home: 'C:\\Users\\王',
  verify: async file => files.includes(file), exists: async file => files.includes(file),
  locations: async () => ({}), relocated: async () => [], ...overrides,
});

test('prefers a valid saved CLI, then the environment override, and ignores stale selections', async () => {
  const preferred = 'D:\\工具 A\\codex.exe', custom = 'D:\\工具 B\\codex.exe';
  const standalone = 'D:\\codex-home\\packages\\standalone\\current\\bin\\codex.exe';
  const files = [preferred, custom, standalone];
  const options = settings(files, { env: { CODEX_HOME: 'D:\\codex-home', CODEX_PET_CODEX_PATH: custom } });
  setPreferredCodexPath(preferred);
  try {
    assert.equal(await resolveCodexExecutableAsync(options), preferred);
    files.shift();
    assert.equal(await resolveCodexExecutableAsync(options), custom);
    files.shift();
    assert.equal(await resolveCodexExecutableAsync(options), standalone);
  } finally { setPreferredCodexPath(null); }
});

test('discovers a registered MSIX on a secondary drive and a running portable desktop app', async () => {
  const msix = 'E:\\WindowsApps\\OpenAI.Codex_12.0.0_x64__2p2nqsd0c76g0';
  const cli = msix + '\\app\\resources\\codex.exe';
  const gui = 'D:\\App Files\\ChatGPT.exe';
  const siblings = 'D:\\App Files\\resources\\codex-cli\\bin\\codex.exe';
  let registrations = { apps: [msix] };
  const options = settings([cli, siblings], { exists: async p => p === gui, locations: async () => registrations });
  assert.equal(await resolveCodexExecutableAsync(options), cli);
  registrations = { running: [gui] };
  assert.equal(await resolveCodexExecutableAsync(options), siblings);
});

test('desktop and .lnk targets resolve to a verified CLI, including OneDrive and redirected desktops', async () => {
  const desktop = 'C:\\OneDrive - Team\\Desktop', link = desktop + '\\Codex.lnk';
  const gui = 'E:\\Codex App\\Codex.exe', cli = 'E:\\Codex App\\resources\\codex.exe';
  const options = settings([cli], {
    locations: async () => ({ desktops: [desktop] }), exists: async p => p === link || p === gui,
    shortcut: async path => path === link ? { target: gui } : null,
  });
  assert.equal(await resolveCodexExecutableAsync(options), cli);
  assert.equal(await resolveWindowsCodexSelection(link, options), cli);
  assert.equal(await resolveWindowsCodexSelection(gui, options), cli);
  assert.equal(await resolveWindowsCodexSelection('Codex.exe', options), null);
  const loose = desktop + '\\Codex.exe';
  assert.equal(await resolveCodexExecutableAsync(settings([loose], { env: { OneDrive: 'C:\\OneDrive - Team' } })), loose);
});

test('reuses overlapping discoveries, retries misses and abandons vanished or replaced selections', async () => {
  let count = 0, result = null, time = 0;
  const resolve = createWindowsResolver(async () => { count++; return result; }, async p => p === result, () => time);
  assert.deepEqual(await Promise.all([resolve(null), resolve(null)]), [null, null]);
  assert.equal(count, 1);
  result = 'first.exe';
  assert.equal(await resolve(null), null);
  time = 5001;
  assert.equal(await resolve(null), 'first.exe');
  result = 'updated.exe';
  assert.equal(await resolve(null), 'updated.exe');
  assert.equal(count, 3);
  result = 'picked.exe';
  assert.equal(await resolve(result), 'picked.exe');
});


test('Store shortcuts use their registered app and ignore unrelated executable targets', async () => {
  const link = 'D:\\Desktop\\ChatGPT.lnk', gui = 'C:\\Windows\\explorer.exe';
  const root = 'E:\\WindowsApps\\OpenAI.Codex_12_x64__2p2nqsd0c76g0';
  const cli = root + '\\app\\resources\\codex.exe';
  const options = settings([cli], { exists: async p => p === link, locations: async () => ({ apps: [root] }),
    shortcut: async () => ({ target: gui, args: 'shell:AppsFolder\\OpenAI.Codex_2p2nqsd0c76g0!App' }) });
  assert.equal(await resolveWindowsCodexSelection(link, options), cli);
  const probes = [];
  assert.equal(await resolveWindowsCodexSelection(link, { ...options, shortcut: async () => ({ target: 'D:\\Tools\\other.exe' }),
    verify: async candidate => { probes.push(candidate); return true; } }), null);
  assert.deepEqual(probes, []);
});
