# DSWhale

<img src="packaging/codex-pet.png" width="80" align="right" alt="DSWhale app icon">

[简体中文](README.md) · [日本語](README.ja.md) · **English (US)**

DSWhale is an animated desktop pet for macOS and Windows. Drag it around your screen, pick an animation, or connect it to Codex to see what your current turn is doing. The pet runs on its own without a Codex account, DSH, or an API key.

[Download for macOS · v0.2.16](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/tag/v0.2.16) · [Download for Windows · v0.2.14](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/tag/v0.2.14)

<img src="docs/images/codex-pet-preview.png" width="640" alt="A blue whale-themed pet displays a Chinese task status and an English Codex Usage bubble.">

*Screenshots from the upstream macOS app. The task states and usage figures are examples.*

## Download and install

| Your computer | Download | First launch |
| --- | --- | --- |
| Mac with Apple silicon, macOS 12 or later | [Apple silicon DMG](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.16/CodexPet-DeepSeekWhale-0.2.16-mac-arm64.dmg) | Drag `DSWhale.app` to Applications, eject the DMG, then open DSWhale. |
| Intel Mac, macOS 12 or later | [Intel DMG](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.16/CodexPet-DeepSeekWhale-0.2.16-mac-x64.dmg) | Follow the same steps. Find your chip under **Apple menu → About This Mac**. |
| Windows 10 or 11, Intel or AMD x64 | [Windows portable ZIP](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.14/CodexPet-DeepSeekWhale-0.2.14-win-x64.zip) | **Extract all** to a folder you plan to keep, then open `DSWhale/DSWhale.exe`. |

The downloads include the runtime and animations. Each has a matching `.sha256` file on the release page. The Mac apps use ad hoc signatures and have no Apple notarization. The Windows executable is unsigned. The Apple silicon app has been run on hardware. The packaged Windows x64 app passed checks for desktop shortcut discovery, communication with the official Codex CLI, tray controls, and animation playback. The Intel binary has been checked for architecture and signing and still needs testing on an Intel Mac. [Windows validation](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/actions/runs/46799356582)

**Upgrading from Codex Pet?** Turn off **Launch at Login** in the old app and quit it. DSWhale uses your existing preferences. If you used launch at login or task hooks, set them up again from the new app in its permanent location.

## Everyday controls

Right-click the pet, or click its icon in the Mac menu bar or Windows notification area. On macOS, DSWhale also appears in the Dock.

| To… | Use |
| --- | --- |
| Move the pet | Drag it. **Stay in Place** pauses automatic movement and still allows dragging. |
| Change how it looks or moves | Choose **Actions**, **Size**, or **Facing**. Running and crab walking have their own movement direction settings. |
| Keep it visible above other windows | Choose **Window Level → Always on Top**. **Normal (Can Be Covered)** follows ordinary window stacking. |
| Change language | Choose Simplified Chinese, Japanese, or English (US). Menus and bubbles update immediately. Text drawn into the animation videos stays in its original language. |
| Start with your computer or exit | Enable **Launch at Login** for your user account, or choose **Quit DSWhale**. |

## Connect to Codex (optional)

Install Codex and sign in on the same computer. On Windows, DSWhale looks for a native CLI, including the one bundled with the Codex desktop app. If you start Codex from the desktop, you can right-click the pet, open **Codex CLI Path → Choose Codex App or Shortcut…**, and select your usual Codex executable or shortcut. DSWhale verifies the CLI and remembers the selection. A CLI installed only inside WSL has its own configuration.

**Check your usage.** Click the pet to see your account’s available short-term and weekly allowances and their reset times in your local time zone. This works before you install any hooks. DSWhale queries the read-only `account/rateLimits/read` interface. The bubble stays open for about 12 seconds and repeated clicks reuse the result for 30 seconds.

**Show task states.**

1. In the DMG or ZIP build, choose **Set Up Codex Task Integration** from the pet menu. When running from source, use `npm run hooks:install` in the project root.
2. Open `/hooks` in the Codex CLI, review the DSWhale entries, and trust the commands you recognize.
3. Start or resume a task. Choose **Check Codex Connection** to see CLI discovery, hook installation, trust, and whether an event has arrived since DSWhale started.

<details>
<summary>How hooks map to pet activity</summary>

| Codex event | What the pet shows |
| --- | --- |
| You submit a message | Thinking |
| Codex calls a tool | Working |
| Codex handles a permission request | Handling a permission request, including automatic review |
| Codex compacts context | Organizing context |
| The current turn ends | Turn complete |
| A session is interrupted or ends | That session returns to idle. Other sessions may still be active. |

The installer backs up existing configuration before merging one handler for each of ten events. It preserves other tools’ hooks. Installing again from the same location keeps one entry per event. If you move the app, move the source checkout, or change its Node.js path, reinstall the hooks and review them again in Codex.

The setup menu item disappears once the handlers are installed. **Check Codex Connection** remains available and reads the current state. Finding the CLI confirms its location. An event receipt confirms delivery since launch. Event support varies between Codex clients and versions. The full set of events has yet to be verified in the desktop client.

</details>

## Troubleshooting and data

| Symptom | What to check |
| --- | --- |
| macOS blocks the app on first launch | Verify the download source and checksum. If your device policy allows it, use the option macOS offers under **System Settings → Privacy & Security → Open Anyway**. |
| A click cannot start Codex | On Windows, check the current executable under **Codex CLI Path**. Select the Codex desktop app, its shortcut, or the native `codex.exe`. If the CLI is found but usage is unavailable, check your Codex login. |
| Usage works but task states are missing | Choose **Check Codex Connection**, review the current path in `/hooks`, then start a turn that calls a tool. |
| A source launch reports missing Electron, rolldown, or shared-core.js | Repeat the dependency and source-launch commands below. On a Mac with a version-managed Node.js installation, launch with `npm start` in your terminal. |

<details>
<summary>Preferences, hook locations, and uninstalling</summary>

| Installation | Preferences and runtime data | Default hooks file |
| --- | --- | --- |
| macOS app | `~/Library/Application Support/Codex Pet/` | `~/.codex/hooks.json` |
| Windows portable app | `%APPDATA%\Codex Pet\` | `%USERPROFILE%\.codex\hooks.json` |
| Source checkout | `.pet-state/` in the project root, with preferences under `chromium/` | The same user hooks file as the packaged app on that OS |

If you set `CODEX_HOME`, the installer uses `hooks.json` in that directory. Event files live in the pet’s `events/` subdirectory. On macOS the launch-at-login entry is `~/Library/LaunchAgents/local.codex-pet.autostart.plist` and its output goes to `autostart.log` in the pet’s data directory.

To uninstall, turn off **Launch at Login**, quit DSWhale, then remove the app or extracted folder. If you installed task integration, remove only the handlers that point to DSWhale from your hooks file. Delete the pet’s data directory if you also want to clear preferences. [Mac installation notes (Chinese)](packaging/安装说明.txt) · [Windows portable guide (Chinese)](packaging/Windows-使用说明.txt)

</details>

## Run and build from source

Clone this repository or extract its source ZIP. Run the commands below from the directory containing `codex-pet/` and the root `package.json`. Use Node.js 24.x with npm and an internet connection for the first dependency download.

**Install dependencies and build the shared desktop script** on either platform.

```sh
npm ci
npm ci --prefix dsh-pet/dsh-pet --ignore-scripts --legacy-peer-deps --include=dev
npm --prefix dsh-pet/dsh-pet run build:desktop-core
```

**Launch on macOS** in Terminal.

```sh
DSH_HOME="$PWD/.runtime" npm --prefix dsh-pet/dsh-pet run ensure:electron
npm start
```

**Launch on Windows** in PowerShell.

```powershell
$env:DSH_HOME = Join-Path $PWD '.runtime'
npm --prefix dsh-pet/dsh-pet run ensure:electron
npm start
```

These commands install Electron in `.runtime/electron/`. Keep the terminal open while the pet runs. Press Ctrl+C to exit.

**Test or package.** Run `npm test` for the application regression suite. Each packaging command writes its output and SHA-256 file to `dist/`.

| Build | Command | Build host |
| --- | --- | --- |
| Both Mac DMGs | `npm run package:mac` | macOS |
| One Mac DMG | `npm run package:mac -- arm64` or `npm run package:mac -- x64` | macOS |
| Windows x64 portable ZIP | `npm run package:win` | Windows or macOS |

<details>
<summary>Launcher, release tooling, and verification</summary>

After setting up the source, you can also double-click `Start Codex Pet.command` on macOS. To restore its executable bit, run `chmod +x "Start Codex Pet.command"`. Terminal launches support an explicit Codex path, for example `CODEX_PET_CODEX_PATH="/actual/path/to/codex" npm start`.

`npm run release:source` creates a source snapshot for distribution. The Windows workflow extracts the ZIP and starts the packaged executable to check its window, tray menu, and animation decoding. See the workflow and the historical Mac verification record for the checks each covers. [Windows workflow](.github/workflows/windows.yml) · [Mac verification record (Chinese)](packaging/CLEAN_INSTALL_VERIFICATION.md) · [Release checklist (Chinese)](RELEASE_CHECKLIST.md)

</details>

## Privacy

Hooks write the event name, a truncated session ID, a timestamp, and an error flag. Prompts, tool inputs, tool outputs, and credentials stay out of those records. The status service listens on `127.0.0.1` with a new access token at each launch. The pet renderer uses sandboxing and context isolation. Usage queries use your local Codex login.

## Credits and licenses

The community developed DSWhale through vibe coding and maintains it independently of OpenAI and DeepSeek. The Codex integration builds on the macOS adaptation by Lucifer-962301. The original desktop pet, animations, icons, and asset-processing tools come from PC2005-cloud. [CodexPet-DSH-macOS v0.2.13](https://github.com/Lucifer-962301/CodexPet-DSH-macOS/releases/tag/v0.2.13) · [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet)

- The code is available under the MIT license with the original copyright notices. [LICENSE](LICENSE)
- The upstream author allows open-source use of the animations, prompts, and source videos and prohibits commercial use. Credit and link to the original repository when displaying or distributing derivatives. The DSWhale app and tray icons use a user-supplied illustration. Eight other icons come from the upstream project. The asset notes describe the known provenance and outstanding licensing questions. [Asset licensing (Chinese)](ASSET_LICENSE.md)
- Electron, Chromium, and the other bundled components retain their own licenses. [Third-party notices (Chinese)](THIRD_PARTY_NOTICES.md)
