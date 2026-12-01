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
