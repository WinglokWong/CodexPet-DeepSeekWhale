This project was created through vibe coding.

**Languages:** [简体中文](README.md) · [日本語](README.ja.md) · **English (US)**

# DSWhale

A desktop pet for macOS and Windows x64 to keep you company while using Codex.

Based on [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet), this adaptation retains transparent animations, dragging, and action playback, and adds Codex task status integration, Usage queries, a menu bar menu, and multiple interface languages. It also works as a standalone desktop pet, with no DSH installation or model API key required.

This is a community adaptation, **not an official OpenAI or DeepSeek product**. Code and assets have different licenses; see the license section below.

> [Download the DSWhale v0.2.13 prerelease for macOS and Windows](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/tag/v0.2.13). DSWhale is based on [CodexPet-DSH-macOS v0.2.13](https://github.com/Lucifer-962301/CodexPet-DSH-macOS/releases/tag/v0.2.13).

## Preview

![DSWhale with Chinese task status and an English Usage bubble](docs/images/codex-pet-preview.png)

*Actual application screenshots with demonstration task states and usage figures, not real account data.*

## Features

- **Desktop companion:** Idle, running, crab walking, and other everyday actions. Drag the pet to reposition it.
- **Size and facing:** Adjust size and select automatic, fixed left, or fixed right facing. Running and crab walking choose their movement direction independently.
- **Stay in place:** Animations continue without automatic movement. Manual dragging remains available.
- **Window level:** Keep the pet on top, or let other windows cover it normally.
- **Menu bar menu:** Click or right-click the pet icon in the macOS menu bar to open the controls without bringing the pet to the front.
- **Codex Usage:** Click the pet to see the current account’s remaining short-term and weekly allowances.
- **Integration diagnostics:** Check Codex availability, hook installation and trust status, and whether an event has arrived since launch.
- **Task integration:** Hooks display states such as thinking, working, handling permission requests, organizing context, and turn completion.
- **Three interface languages:** Simplified Chinese, Japanese, and English (US).
- **Launch at login:** Enable or disable it in the menu.

## Download and install

### Windows x64 portable build

On Windows 10 or 11 with an Intel or AMD x64 processor, extract the entire [CodexPet-DeepSeekWhale-0.2.13-win-x64.zip](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.13/CodexPet-DeepSeekWhale-0.2.13-win-x64.zip) archive to a permanent folder, then open `DSWhale/DSWhale.exe`. Use the notification area icon or right-click the pet for controls. The runtime is included. For task integration, install and sign in to the native Windows Codex CLI, install the hooks from the pet menu, and review them in `/hooks`.

To build the ZIP on Windows or macOS, run `npm ci`, then `npm ci --prefix dsh-pet/dsh-pet --ignore-scripts --legacy-peer-deps --include=dev`, then `npm run package:win` from the repository root. The ZIP and its SHA-256 checksum appear in `dist/`.

### Choose a macOS installer

Requires **macOS 12 or later**. Choose the DMG for your Mac’s processor.

| Mac type | Installer |
| --- | --- |
| Apple silicon, such as M1, M2, M3, or M4 | [CodexPet-DeepSeekWhale-0.2.13-mac-arm64.dmg](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.13/CodexPet-DeepSeekWhale-0.2.13-mac-arm64.dmg) |
| Intel processor | [CodexPet-DeepSeekWhale-0.2.13-mac-x64.dmg](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.13/CodexPet-DeepSeekWhale-0.2.13-mac-x64.dmg) |

To check your chip, open the Apple menu → **About This Mac**. The installer includes its runtime; you do not need to install Node.js, npm, or Electron.

### Install and launch

1. Open the DMG and drag **DSWhale.app** into **Applications**.
2. Open DSWhale from Applications. Its icon appears in the Dock and the menu bar while it is running.
3. Right-click the pet or click its menu bar icon to adjust settings.

Finish copying the app before launching it. In particular, do not install task integration or enable launch at login while running from the DMG.

The current installer uses ad hoc signing and **has no Developer ID signature or Apple notarization**. If macOS blocks it, verify the download source, then follow the system prompt under **System Settings → Privacy & Security → Open Anyway**. Organization-managed devices may not permit this.

After restarting your Mac, open DSWhale from Applications, or enable launch at login beforehand. Additional [installation notes (Chinese)](packaging/安装说明.txt) are available.

## Everyday use

| Action | Result |
| --- | --- |
| Click the pet | Show Codex Usage, or a message if Codex is unavailable |
| Drag the pet | Reposition it manually |
| Right-click the pet | Open action, size, facing, language, and other settings |
| Click or right-click the menu bar icon | Open the same control menu |
| Enable staying in place | Prevent automatic movement while allowing manual dragging |
| Select normal window level | Preserve the current stacking position when switching; subsequent interactions follow normal window ordering |
| Enable launch at login | Start automatically the next time the current user logs in to macOS |
| Choose Quit | Close the pet |

Size, facing, language, the stay-in-place setting, and window level are saved. Fixed facing does not force running or crab walking to move in only one direction.

Changing language updates menus, action names, task states, and Usage messages. **Text already drawn into animation videos does not change.** Bubbles use system fonts; no third-party font files are bundled.

## Connect to Codex

A Codex account is not required for the standalone pet. Both features below are optional and require your own local Codex installation and login. This project includes no accounts, API keys, or login credentials.

### Click to view Usage

Clicking the pet shows the available short-term and weekly remaining allowances and their reset times in your local time zone. The bubble closes after about 12 seconds. Repeated clicks reuse results cached for 30 seconds.

Usage comes from Codex’s read-only `account/rateLimits/read` interface. **Task hooks are not required.** Queries do not purchase allowance or spend reset credits. Available windows depend on the data returned for your account.

The app looks for a CLI bundled with an installed Codex or ChatGPT app, as well as executables on PATH and in common installation directories. Query failures do not affect ordinary pet features.

### Install task integration

**DMG installation:** Right-click the pet and choose the option to install Codex task integration.

**Source installation:** Run this in the project root:

```sh
npm run hooks:install
```

Then open `/hooks` in a Codex CLI that supports hooks, review and trust the pet’s entries, and start or resume a task. Once installation is complete, the installation entry disappears from both the pet and menu bar menus. Trust status remains available in the Codex integration diagnostics.

The installer backs up existing configuration before organizing the pet’s entries. It uses `~/.codex/hooks.json`, or the directory specified by `CODEX_HOME`. It keeps one pet hook per event, 10 in total, and preserves other tools’ hooks. Reinstalling the same configuration does not add duplicates, and restarting the pet does not reinstall hooks.

Reinstall integration after moving the app or source directory, or changing the Node.js path. Codex may require another review when a command or script changes. This project does not automatically trust hooks.

### Check integration

Open the pet or menu bar menu and choose the Codex integration check. A diagnostic bubble appears for about 20 seconds:

- **Codex:** Whether an executable was found; this does not confirm login or a successful Usage query.
- **Hooks:** Whether installation matches the current path, whether duplicate entries exist, or whether configuration could not be read.
- **Trust:** Confirmed, review needed in `/hooks`, or temporarily unknown. A failed query is not automatically treated as a lack of authorization.
- **Events:** Whether a valid event has arrived since launch. If none has arrived, start a new task and check again. A previous event does not mean a task is still running.

Diagnostics are read-only: they do not install, trust, or modify hooks, and do not read or display prompts, conversation content, or credentials. All three interface languages are supported.

### Task states

| Event | Pet message or behavior |
| --- | --- |
| Message submitted | Thinking |
| Tool invoked | Working |
| Permission requested | Handling a permission request |
| Context compacted | Organizing context |
| Turn ended | Turn complete |
| Interrupted or session ended | That session returns to idle; other sessions may remain active |

Handling a permission request may mean Codex is reviewing it automatically; **it does not necessarily mean you need to approve anything**. Turn completion means that turn has ended, not that the entire project is finished.

A real CLI session-end event and hook installation, execution, and state delivery in a temporary environment have been verified. Event support may vary by Codex client and version. **Not all events have been verified in the Codex desktop app.**

## Troubleshooting

| Issue | What to do |
| --- | --- |
| Pet missing after restarting the Mac | Open DSWhale from Applications, or enable launch at login |
| Other windows cover the pet | Select the always-on-top option from the menu bar menu |
| Clicking reports that Codex cannot start | Check that Codex is installed and logged in; the standalone pet still works |
| Usage works but task status does not change | Usage and hooks are separate; check integration paths, trust, and client event support |
| Many hook entries | One entry for each of 10 events is normal; reinstall integration to consolidate duplicate paths |
| Pet can still be dragged when staying in place | Expected: the setting only prevents automatic movement |
| Chinese text remains in animations in Japanese or English | Text embedded in videos is part of the original assets; interface translation does not alter videos |
| Source launch reports missing Electron, rolldown, or shared-core.js | Repeat the dependency installation steps below |
| Double-clicking the launcher fails but terminal launch works | Use `npm start`; the double-click environment may not find Node.js installed through a version manager |

### Data locations and uninstalling

| Data | DMG installation | Source installation |
| --- | --- | --- |
| Preferences and runtime data | `~/Library/Application Support/Codex Pet/` | `.pet-state/` in the project; preferences are in its `chromium/` subdirectory |
| Hook event files | `events/` in the user data directory above | `.pet-state/events/` |
| Launch-at-login log | `autostart.log` in that user data directory | `.pet-state/autostart.log` |

Launch-at-login configuration is stored at `~/Library/LaunchAgents/local.codex-pet.autostart.plist`. The packaged version launches the installed app; the source version launches local Node.js and the project script. Disable launch at login before moving either installation, then enable it again afterward.

To uninstall, disable launch at login, quit the pet, and delete the app or source directory. If you no longer need integration, remove the handlers whose commands point to DSWhale from your hooks configuration, preserving other tools’ entries. User data can be deleted separately if desired.

## Run and build from source

DMG users can skip this section. These commands target macOS and recommend **Node.js 24.x** (including npm). Initial installation requires internet access. For Windows builds, use the portable build instructions above.

### 1. Get the source

Download and extract this repository’s source ZIP, or clone the repository. Open the project root containing `codex-pet/`, `package.json`, and `Start Codex Pet.command`.

Use the **CodexPet-DSH-macOS adaptation**: the original dsh-pet repository does not include this project’s Codex integration.

```sh
node --version
npm --version
```

If these commands are unavailable, install Node.js and reopen your terminal.

### 2. Install runtime dependencies

From the project root:

```sh
(
  set -e
  PET_PROJECT_ROOT="$PWD"
  cd "$PET_PROJECT_ROOT/dsh-pet/dsh-pet"
  npm ci --ignore-scripts --legacy-peer-deps --include=dev
  npm run build:desktop-core
  DSH_HOME="$PET_PROJECT_ROOT/.runtime" npm run ensure:electron
)
```

This installs dependencies from the lockfile, generates shared scripts, and places Electron in `.runtime/electron/`. The download script uses the npmmirror mirror by default. No DSH host installation is needed.

### 3. Launch

From the project root:

```sh
npm start
```

Keep the terminal open; press `Control+C` to quit. You can also double-click `Start Codex Pet.command`. If it lacks execute permission, run:

```sh
chmod +x "Start Codex Pet.command"
```

For a custom Codex installation, specify the actual executable path for this launch:

```sh
CODEX_PET_CODEX_PATH="/actual/path/to/codex" npm start
```

### 4. Test and package

After installing the runtime dependencies, run from the project root:

```sh
npm ci
npm test
npm run package:mac
```

To build only one architecture:

```sh
npm run package:mac -- arm64
# Or:
npm run package:mac -- x64
```

Installers and `.sha256` files are written to `dist/` without automatic uploading. Packaging excludes local configuration, backups, third-party fonts, and unused memes, and retains license files.

Dependency installation, building, launching, and arm64 DMG verification have been completed from a separate source directory. **Intel hardware, another clean Mac, and the minimum supported macOS version have not undergone hardware acceptance testing.** See the [clean installation verification record (Chinese)](packaging/CLEAN_INSTALL_VERIFICATION.md) for the exact scope.

Maintainers can run `npm run release:source` to create a release source snapshot without old Git history, private screenshots, or experimental files. See the [release checklist (Chinese)](RELEASE_CHECKLIST.md).

## Privacy and security

- Hooks record only event names, truncated session IDs, timestamps, and error flags—not prompts, tool input/output, or credentials.
- The local status service listens only on `127.0.0.1` and uses a random access credential generated at each launch. It is not a public network service.
- Renderer windows use sandboxing and context isolation, with navigation and interface access restricted.
- No personal account configuration is bundled. Usage queries use your local Codex login.

## Credits and licenses

Thanks to **[PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet)** for the original code, animations, icons, and asset-processing tools. This adaptation adds standalone macOS operation and Codex integration.

- **Code:** MIT, retaining the original copyright notices. See [LICENSE](LICENSE).
- **Upstream animations, prompts, and source videos:** The author permits open-source use and prohibits commercial use. These assets must not be treated as MIT-licensed. Link to the original repository when introducing, displaying, or distributing derivatives.
- The DSWhale app and tray icons use a user-supplied illustration. Eight supporting icons come from PC2005-cloud/dsh-pet. See [asset licensing (Chinese)](ASSET_LICENSE.md) for provenance and scope.
- **Electron, Chromium, and other third-party components:** Distributed under their respective licenses. See [third-party notices (Chinese)](THIRD_PARTY_NOTICES.md).

The root MIT LICENSE does not replace the license terms of third-party assets or components.
