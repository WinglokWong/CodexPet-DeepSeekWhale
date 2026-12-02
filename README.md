# DSWhale

<img src="packaging/codex-pet.png" width="80" align="right" alt="DSWhale 应用图标">

**简体中文** · [日本語](README.ja.md) · [English (US)](README.en.md)

一只住在 macOS 或 Windows 桌面上的小鲸鱼。它会散步、打瞌睡，也能在你使用 Codex 时用气泡告诉你任务进展。桌宠可以独立使用。想查看剩余额度或同步任务时，再连接自己的 Codex 账号。

[下载 macOS v0.2.16](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/tag/v0.2.16) · [下载 Windows v0.2.14](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/tag/v0.2.14)

<img src="docs/images/codex-pet-preview.png" width="640" alt="左侧是中文任务气泡，右侧是英文 Codex 额度气泡">

*上游 macOS 版的界面示例，任务状态和额度数字均为演示数据。*

## 下载与安装

| 你的电脑 | 安装包 | 首次启动 |
| --- | --- | --- |
| macOS 12 及以上，Apple 芯片（M 系列） | [下载 ARM64 DMG](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.16/CodexPet-DeepSeekWhale-0.2.16-mac-arm64.dmg) | 把 `DSWhale.app` 拖进「应用程序」，弹出 DMG，再打开应用 |
| macOS 12 及以上，Intel 芯片 | [下载 Intel DMG](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.16/CodexPet-DeepSeekWhale-0.2.16-mac-x64.dmg) | 与 Apple 芯片版相同 |
| Windows 10／11，64 位 Intel 或 AMD 处理器 | [下载 x64 便携 ZIP](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.14/CodexPet-DeepSeekWhale-0.2.14-win-x64.zip) | **全部解压**到长期使用的位置，打开 `DSWhale` 文件夹，双击 `DSWhale.exe` |

安装包自带运行环境，普通用户无需安装 Node.js、DSH 或填写 API Key。Mac 芯片类型可以在苹果菜单 →「关于本机」查看。运行时，Mac 的 Dock 和菜单栏都会显示图标。在 Windows 上，菜单入口位于时钟旁的通知区域。

<details>
<summary>校验下载、首次打开与旧版升级</summary>

- 发布页提供每个安装包对应的 `.sha256` 文件。Mac 版采用本地临时签名，未经 Apple 公证。Windows 版未签名。若 macOS 阻止打开，请先核对下载来源和校验值，个人设备可按「系统设置 → 隐私与安全性」中的系统提示操作。
- 从 **Codex Pet** 升级时，先关闭旧版的「开机自启」并退出，再打开 DSWhale。原有偏好会继续沿用。使用过自启或任务联动的用户，请在新位置重新启用相应功能。
- Apple 芯片版已实机验证窗口、Dock 和菜单栏。Windows x64 成品已验证桌面快捷方式查找、与官方 Codex CLI 的通信、托盘和动画播放。Intel 包已检查架构与签名，仍待 Intel Mac 实机验收。[Windows 原生验证记录](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/actions/runs/46799356582)。更多安装和校验步骤见 [macOS 安装说明](packaging/安装说明.txt) 和 [Windows 使用说明](packaging/Windows-使用说明.txt)。

</details>

## 日常操作

| 想做什么 | 怎么操作 |
| --- | --- |
| 移动桌宠 | 按住桌宠拖动。选择「固定在原地」后仍可手动拖动，播放动作时会留在原处。 |
| 换动作、大小或朝向 | 右键桌宠打开菜单。奔跑、螃蟹走路的移动方向可分别设置。 |
| 找回被遮住的桌宠 | 点击菜单栏或托盘图标，选择「始终置顶」。想让其他窗口盖住桌宠时，选择「普通层级」。 |
| 看 Codex 剩余额度 | 登录本机 Codex 后单击桌宠。 |
| 切换语言、自启或退出 | 在同一菜单中选择简体中文、日本語或 English (US)，切换「开机自启」或选择「退出 DSWhale」。 |

窗口层级、大小、朝向、语言和原地模式都会保存。菜单、动作名称和气泡会跟随语言设置。动画里画好的文字保留原样。

## 连接 Codex（可选）

先在本机安装并登录 Codex。macOS 支持 Codex／ChatGPT 应用内置的 CLI 或独立安装的 CLI。Windows 版会自动寻找原生 CLI，包括 Codex 桌面应用附带的 CLI。若你平时从桌面启动 Codex，也可以右键桌宠，打开「Codex CLI 路径 → 选择 Codex 程序或快捷方式…」，选中平时使用的 Codex 程序或快捷方式。DSWhale 会验证 CLI 并记住选择。仅在 WSL 中安装的 Codex 使用另一套环境。

**查看额度。** 单击桌宠即可查看当前账号提供的短期和每周剩余额度，以及按本地时间显示的重置时间。额度查询直接调用只读接口 `account/rateLimits/read`，无需安装任务 hooks。气泡约 12 秒后收起，30 秒内重复点击会复用查询结果。

**显示任务状态。**

1. 在已安装的 DSWhale 中右键桌宠，选择「安装 Codex 任务联动」。从源码运行时，在项目根目录执行 `npm run hooks:install`。
2. 在支持 hooks 的 Codex CLI 中打开 `/hooks`，审核并信任桌宠条目。
3. 新建或恢复一项任务。桌宠会在提交消息、调用工具、处理权限请求、整理上下文和本轮结束时切换状态。选择「检查 Codex 联动」可以查看本次启动是否收到事件。

<details>
<summary>联动配置、诊断结果和任务状态</summary>

- 安装器在修改前备份现有配置，保留其他工具的 hooks。默认文件为 `~/.codex/hooks.json`（Windows 为 `%USERPROFILE%\.codex\hooks.json`），也支持 `CODEX_HOME`。桌宠监听 10 种事件，每种一条，重复安装相同配置会保留已有条目。
- 完整安装后，菜单会隐藏安装入口。「检查 Codex 联动」会列出 CLI、hooks 和信任状态，以及本次启动是否收到有效事件。这个检查只读，结果气泡约 20 秒后收起。移动应用、源码或 Node.js 后，需重新安装联动，并按 Codex 提示审核新路径。
- 「正在处理权限请求」也包括自动审核。「本轮完成」对应当前一轮任务。中断或结束会话时，其他会话仍可能在工作。桌面端能收到哪些事件取决于 Codex 的客户端和版本。

</details>

## 常见问题与数据位置

| 遇到的情况 | 可以这样处理 |
| --- | --- |
| 点击桌宠提示无法启动 Codex | Windows 上打开「Codex CLI 路径 → 查看当前路径…」检查实际使用的 CLI。未找到时，选桌面上的 Codex 程序或快捷方式，也可直接选原生 `codex.exe`。已找到但读不到额度时，检查本机 Codex 的登录状态。 |
| 能看额度，但任务气泡没变化 | 打开「检查 Codex 联动」，核对安装路径和信任状态，再新建任务测试。如果移动过应用，请重新安装联动。 |
| 重启电脑后找不到桌宠 | 从「应用程序」或 Windows 解压目录重新打开 DSWhale，也可以在菜单中开启「开机自启」。 |
| 源码启动提示缺少 Electron、rolldown 或 shared-core.js | 按下一节依次安装依赖、生成桌面核心并下载 Electron。Mac 双击启动脚本找不到 Node.js 时，可从终端运行 `npm start`。 |

**偏好与事件目录**沿用旧版名称，方便升级。

| 运行方式 | 数据位置 |
| --- | --- |
| macOS 应用 | `~/Library/Application Support/Codex Pet/` |
| Windows 便携版 | `%APPDATA%\Codex Pet\` |
| 从源码运行 | 项目下的 `.pet-state/`，偏好在 `chromium/` 子目录 |

事件文件位于以上目录的 `events/`。macOS 自启项为 `~/Library/LaunchAgents/local.codex-pet.autostart.plist`，自启日志为数据目录下的 `autostart.log`。卸载前先关闭自启并退出桌宠，再删除应用或解压目录。若要移除联动，从 `hooks.json` 中删除指向桌宠的处理器即可。偏好数据可按需另行删除。

## 从源码运行与构建

开发建议使用 **Node.js 24.x**（含 npm）。克隆本仓库，在含 `package.json` 的项目根目录执行以下命令。首次安装需要联网。

```sh
npm ci
npm ci --prefix dsh-pet/dsh-pet --ignore-scripts --legacy-peer-deps --include=dev
```

<details>
<summary>在本机启动桌宠</summary>

先指定 Electron 的下载目录。下面是 macOS 终端命令。

```sh
export DSH_HOME="$PWD/.runtime"
```

在 Windows PowerShell 中使用这一行。

```powershell
$env:DSH_HOME = Join-Path $PWD '.runtime'
```

接着在同一个终端中构建桌面核心、下载 Electron 并启动桌宠。

```sh
npm --prefix dsh-pet/dsh-pet run build:desktop-core
npm --prefix dsh-pet/dsh-pet run ensure:electron
npm start
```

Electron 默认通过 npmmirror 下载到 `.runtime/electron/`。源码运行期间保持终端打开，按 Ctrl+C 退出。Mac 完成依赖安装后也可双击 `Start Codex Pet.command`。如需补上执行权限，运行 `chmod +x "Start Codex Pet.command"`。

</details>

<details>
<summary>运行测试、生成发行包与维护图标</summary>

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行桌宠回归测试 |
| `npm run package:win` | 在 Windows 或 macOS 构建 Windows x64 便携 ZIP |
| `npm run package:mac` | 在 macOS 构建 Apple 芯片和 Intel 两种 DMG。追加 `-- arm64` 或 `-- x64` 可只构建一种 |
| `npm run release:source` | 导出独立的发布源码快照 |

安装包和校验文件输出至 `dist/`。Windows 工作流会在构建后解压 ZIP，启动其中的 EXE 并检查动画解码。参见 [Windows 构建工作流](.github/workflows/windows.yml)、[上游全新目录验证记录](packaging/CLEAN_INSTALL_VERIFICATION.md) 与 [发布检查清单](RELEASE_CHECKLIST.md)。

macOS 26 的白底图标设计位于 `packaging/macos/Icon.icon`，较早系统使用 `packaging/codex-pet.icns`。常规打包使用已编译的图标。使用 Icon Composer 修改设计后，可在装有 Xcode 26 的 Mac 上运行以下命令更新资源。

```sh
mkdir -p build/mac-icon-catalog
xcrun actool packaging/macos/Icon.icon --compile build/mac-icon-catalog --app-icon Icon --output-partial-info-plist build/mac-icon-catalog/Info.plist --target-device mac --minimum-deployment-target 26.0 --platform macosx
cp build/mac-icon-catalog/Assets.car packaging/macos/Assets.car
```

</details>

## 隐私

任务 hooks 只记录事件名、截断后的会话 ID、时间和错误标记，不保存提示词、工具输入输出或凭证。状态服务只监听 `127.0.0.1`，每次启动都会生成新的访问凭证。渲染窗口启用沙箱与上下文隔离。额度查询使用本机 Codex 登录状态。

## 致谢与许可

DSWhale 是通过 vibe coding 开发的社区作品，与 OpenAI、DeepSeek 均无官方关联。桌宠代码和动画源自 [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet)，Codex 联动及独立 macOS 应用源自 [Lucifer-962301/CodexPet-DSH-macOS v0.2.13](https://github.com/Lucifer-962301/CodexPet-DSH-macOS/releases/tag/v0.2.13)。

- **代码**采用 MIT 许可，并保留原作者版权声明。见 [LICENSE](LICENSE)。
- **动画、提示词和源视频**遵循上游素材条款，允许开源使用、禁止商用。介绍、展示或分发衍生作品时，请附原作者仓库链接。[PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet)
- **应用及托盘图标**取自用户提供的插画，另有 8 张配套图标来自上游。来源及授权范围详见 [素材许可](ASSET_LICENSE.md)。
- **Electron、Chromium 等组件**按各自许可证分发。见 [第三方声明](THIRD_PARTY_NOTICES.md)。
