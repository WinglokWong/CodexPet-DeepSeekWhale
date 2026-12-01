本项目为 vibe coding 作品。

**语言：** **简体中文** · [日本語](README.ja.md) · [English (US)](README.en.md)

# DSWhale

一只可以陪你使用 Codex 的桌宠，提供 macOS 应用和 Windows x64 便携构建。

基于 [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet) 改造，保留原项目的透明动画、拖拽和动作播放，增加 Codex 任务状态联动、Usage 查询、状态栏菜单和多语言支持。可以作为普通桌宠独立运行，不需要安装 DSH，也不需要填写模型 API Key。

本项目为社区改造版，**不是 OpenAI 或 DeepSeek 官方产品**。代码与素材采用不同许可，详见文末说明。

> [下载 DSWhale v0.2.13 预发布版（macOS 和 Windows）](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/tag/v0.2.13)。DSWhale 基于 [CodexPet-DSH-macOS v0.2.13](https://github.com/Lucifer-962301/CodexPet-DSH-macOS/releases/tag/v0.2.13) 改造。

## 效果预览

![DSWhale 中文任务气泡与英文 Usage 示例](docs/images/codex-pet-preview.png)

*实际应用界面截图；任务状态与额度数字为演示数据，不代表真实账号。*

## 功能

- **桌面陪伴**：待机、奔跑、螃蟹走路和多种日常动作，支持拖拽调整位置。
- **大小和朝向**：调整宠物大小，选择自动、固定向左或固定向右；奔跑和螃蟹走路独立选择移动方向。
- **固定在原地**：继续播放动作，但不自动移动；仍然可以手动拖动调整位置。
- **窗口层级**：始终置顶，或像普通窗口一样被其他窗口遮挡。
- **状态栏菜单**：点击或右键点击状态栏宠物图标，打开控制菜单；打开菜单不会主动把宠物抬到最前面。
- **Codex Usage**：点击宠物查看当前账号的短期与每周剩余额度。
- **联动检查**：从菜单查看 Codex 是否可用、hooks 安装与信任状态，以及本次启动是否收到事件。
- **任务联动**：通过 hooks 展示思考、工作、权限请求处理、整理上下文和本轮完成等状态。
- **三种界面语言**：简体中文、日本語、English (US)。
- **登录后自启**：可在菜单中开启或关闭。

## 下载安装

### Windows x64 便携版

在装有 64 位 Intel 或 AMD 处理器的 Windows 10／11 电脑上，将 [CodexPet-DeepSeekWhale-0.2.13-win-x64.zip](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.13/CodexPet-DeepSeekWhale-0.2.13-win-x64.zip) **全部解压**到打算保留的位置，打开解压后的 `DSWhale` 文件夹，双击 `DSWhale.exe`。运行环境和动画都在这个文件夹里。普通桌宠无需安装 Node.js 或登录 Codex。

右键桌宠或点击任务栏通知区域的宠物图标可以打开菜单。要联动任务，请在 Windows 安装并登录原生 Codex CLI，在桌宠菜单里选择「安装 Codex 任务联动」，然后在 Codex 的 `/hooks` 中审核条目。配置、校验和卸载步骤见 [Windows 使用说明](packaging/Windows-使用说明.txt)。

### 选择 macOS 安装包

系统要求为 **macOS 12 或更新版本**。请按芯片类型选择安装包。

| 你的 Mac | 安装包 |
| --- | --- |
| Apple 芯片，如 M1、M2、M3、M4 | [CodexPet-DeepSeekWhale-0.2.13-mac-arm64.dmg](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.13/CodexPet-DeepSeekWhale-0.2.13-mac-arm64.dmg) |
| Intel 处理器 | [CodexPet-DeepSeekWhale-0.2.13-mac-x64.dmg](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.13/CodexPet-DeepSeekWhale-0.2.13-mac-x64.dmg) |

不知道自己的芯片类型时，打开苹果菜单 → **关于本机**查看。安装包自带运行环境，普通用户不需要安装 Node.js、npm 或 Electron。

### 安装与首次启动

1. 打开 DMG，将 **DSWhale.app** 拖入 **Applications（应用程序）**。
2. 从“应用程序”文件夹打开 DSWhale。运行时，Dock 和顶部菜单栏都会显示桌宠图标。
3. 宠物出现后，右键点击宠物或点击状态栏图标，即可调整设置。

请先完成复制再启动，尤其不要在 DMG 内安装 Codex 任务联动或开启自启。

当前安装包采用本地临时签名，**没有 Developer ID 签名和 Apple 公证**。如果 macOS 阻止打开，请先核实下载来源，再按系统提示到“系统设置 → 隐私与安全性”中选择“仍要打开”。受组织管理的设备可能不允许此操作。

重新开机后，从“应用程序”打开 DSWhale 即可；也可以提前在宠物菜单中开启“开机自启”。详细步骤见 [安装说明](packaging/安装说明.txt)。

## 日常使用

| 操作 | 效果 |
| --- | --- |
| 点击宠物 | 查询并显示 Codex Usage；没有可用 Codex 时显示提示 |
| 拖动宠物 | 手动调整宠物位置 |
| 右键宠物 | 打开动作、大小、朝向、语言等设置 |
| 点击或右键状态栏图标 | 打开同一份控制菜单 |
| 勾选“固定在原地” | 阻止动作自动移动，保留手动拖拽 |
| 选择“普通层级” | 切换时保留当前前后位置，之后按普通窗口规则叠放 |
| 勾选“开机自启” | 当前用户下次登录 macOS 后自动启动 |
| 菜单中选择退出 | 关闭桌宠 |

大小、朝向、语言、固定位置开关和窗口层级会保存。选择固定朝向不会把奔跑、螃蟹走路锁死为同一个移动方向。

语言切换覆盖菜单、动作名称、任务状态和 Usage 提示。**动画视频里原本画好的文字不会随语言改变。** 气泡使用系统字体，不随安装包分发第三方字体文件。

## 连接 Codex

普通桌宠无需 Codex 账号。下面两项功能均为可选，需要使用者在自己的电脑上安装并登录 Codex；本项目不附带任何账号、API Key 或登录凭证。

### 点击查看 Usage

点击宠物后，气泡显示当前 Codex 账号可用的短期、每周剩余额度及本地重置时间。气泡约 12 秒后收起，连续点击会复用 30 秒内的查询结果。

Usage 通过 Codex 的 `account/rateLimits/read` 只读接口获取，**不需要安装任务 hooks**，也不会购买额度或消耗重置券。账号未提供相应窗口数据时，以实际返回结果为准。

应用会尝试查找已安装的 Codex／ChatGPT 应用内置 CLI，以及 PATH 和常见命令安装目录。查询失败不影响普通桌宠功能。

### 安装任务联动

**DMG 安装版：**右键宠物 → **安装 Codex 任务联动**。

**源码版：**在项目根目录执行：

```sh
npm run hooks:install
```

随后在支持 hooks 的 Codex CLI 中打开 `/hooks`，审核并信任桌宠条目，再新建或恢复任务。完整安装后，宠物右键菜单和状态栏菜单会自动隐藏安装联动入口；信任状态仍可通过“检查 Codex 联动”查看。

安装器会先备份已有配置，再整理桌宠条目。默认配置文件为 `~/.codex/hooks.json`；设置了 `CODEX_HOME` 时使用该目录。每种事件保留一条桌宠 hook，共 10 条；保留其他工具的 hooks。重复安装相同配置不会叠加，重启宠物也不会重新添加。

移动应用或源码目录、更换 Node.js 路径后，需要重新安装联动。命令或脚本变化时，Codex 可能要求再次审核；本项目不会自动信任 hooks。

### 检查联动是否正常

右键宠物或点击状态栏图标 → **检查 Codex 联动**。气泡会显示诊断结果，并在约 20 秒后收起：

- **Codex**：是否找到可执行程序，不代表已登录或额度查询成功。
- **Hooks**：当前路径是否完整安装、是否出现重复条目，或配置是否无法读取。
- **信任**：已确认、需要在 `/hooks` 审核，或暂时无法确认。查询失败不会自动视为未授权。
- **事件**：本次启动是否收到过有效事件。尚未收到时，可新建任务执行后再检查；收到过事件不代表当前仍有任务运行。

检查是只读操作，不安装、不信任、不修改 hooks，也不读取或展示提示词、会话内容和凭证。中日英界面均支持。

### 任务状态说明

| 事件 | 宠物提示 |
| --- | --- |
| 提交消息 | 正在思考 |
| 调用工具 | 正在工作 |
| 权限请求 | 正在处理权限请求 |
| 压缩上下文 | 正在整理上下文 |
| 本轮结束 | 本轮完成 |
| 中断或会话结束 | 相应会话回到待机；其他会话仍可能保持工作状态 |

“正在处理权限请求”也可能表示 Codex 正在自动审核，**不等于正在等待你点击确认**。“本轮完成”表示这一轮结束，不保证整个项目已经完成。

已验证 CLI 的真实会话结束事件，以及临时环境中的 hook 安装、执行和状态传递。不同 Codex 客户端和版本的事件支持可能不同，**尚未验证 Codex 桌面端会触发全部事件**。

## 常见问题

| 问题 | 处理方式 |
| --- | --- |
| 重启电脑后找不到宠物 | 从“应用程序”打开 DSWhale，或在菜单开启自启 |
| 宠物被其他窗口挡住 | 通过状态栏菜单选择“始终置顶” |
| 点击显示无法启动 Codex | 确认 Codex 已安装并登录；普通桌宠仍可使用 |
| Usage 可用，但任务状态没变化 | Usage 和 hooks 是独立功能；检查联动路径、信任状态及客户端事件支持 |
| hooks 看起来很多 | 10 种事件各一条是正常情况；重复路径可通过重新安装联动整理 |
| 固定在原地后还能拖动 | 这是预期行为，该开关只限制动作自动移动 |
| 日语／英语界面仍有中文动画文字 | 视频里的文字属于原始素材，界面翻译不会修改视频 |
| 源码启动提示 Electron、rolldown 或 shared-core.js 缺失 | 重新执行下方源码依赖安装步骤 |
| 双击启动脚本失败，但终端能启动 | 先使用 `npm start`；双击环境可能找不到版本管理器安装的 Node.js |

### 数据位置与卸载

| 内容 | DMG 安装版 | 源码版 |
| --- | --- | --- |
| 偏好与运行数据 | `~/Library/Application Support/Codex Pet/` | 项目中的 `.pet-state/`；偏好在其 `chromium/` 子目录 |
| hooks 事件文件 | 上述用户数据目录中的 `events/` | `.pet-state/events/` |
| 自启日志 | 上述用户数据目录中的 `autostart.log` | `.pet-state/autostart.log` |

自启配置位于 `~/Library/LaunchAgents/local.codex-pet.autostart.plist`。安装版启动已安装的应用，源码版启动本机 Node.js 和项目脚本；移动路径前请先关闭自启，移动后再开启。

卸载前，先关闭自启并退出宠物，再删除应用或源码目录。如不再使用联动，从 hooks 配置中删除命令指向 DSWhale 的处理器，保留其他工具的条目。用户数据可按需另外删除。

## 从源码运行与构建

便携包和 DMG 都自带运行环境。以下构建步骤建议使用 **Node.js 24 系列**（包含 npm）；首次安装依赖需要联网。

### Windows 开发与打包

在项目根目录打开 PowerShell，执行以下命令。最后一条命令生成 `dist/CodexPet-DeepSeekWhale-0.2.13-win-x64.zip` 和同名 `.sha256` 校验文件。这三条命令也可在 macOS 上交叉打包。

```sh
npm ci
npm ci --prefix dsh-pet/dsh-pet --ignore-scripts --legacy-peer-deps --include=dev
npm run package:win
```

在 Windows 上直接从源码启动时，从项目根目录执行以下 PowerShell 命令。Electron 安装在项目自己的 `.runtime` 目录。

```powershell
$env:DSH_HOME = Join-Path $PWD '.runtime'
npm --prefix dsh-pet/dsh-pet run build:desktop-core
npm --prefix dsh-pet/dsh-pet run ensure:electron
npm start
```

运行 `npm test` 可执行回归测试。Windows 构建工作流还会解压成品，启动其中的 EXE 并检查动画解码。

### macOS 开发与打包

#### 1. 获取源码

下载本仓库的源码 ZIP 并解压，或克隆本仓库。进入包含 `codex-pet/`、`package.json` 和 `Start Codex Pet.command` 的项目根目录。

这里需要的是 **CodexPet-DSH-macOS 改造版**；原始 dsh-pet 仓库不包含本项目的 Codex 适配。

```sh
node --version
npm --version
```

如果找不到命令，请先安装 Node.js，再重新打开终端。

#### 2. 安装运行依赖

在项目根目录执行：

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

这会按锁文件安装独立桌宠需要的依赖、生成共享脚本，并将 Electron 放入本项目的 `.runtime/electron/`。下载脚本默认使用 npmmirror 镜像。无需安装 DSH 宿主。

#### 3. 启动

仍在项目根目录执行：

```sh
npm start
```

终端需保持打开，按 `Control+C` 退出。也可双击 `Start Codex Pet.command`；如缺少执行权限，先运行：

```sh
chmod +x "Start Codex Pet.command"
```

如果 Codex 安装在自定义位置，可为本次启动指定实际可执行文件路径：

```sh
CODEX_PET_CODEX_PATH="/实际路径/codex" npm start
```

#### 4. 测试与打包

完成上述依赖安装后，在项目根目录执行：

```sh
npm ci
npm test
npm run package:mac
```

只构建一种架构：

```sh
npm run package:mac -- arm64
# 或
npm run package:mac -- x64
```

macOS 26 的白底图标来自 `packaging/macos/Icon.icon`，旧版 macOS 使用 `packaging/codex-pet.icns`。普通打包直接使用已编译的图标。如果用 Icon Composer 修改了设计，可在装有 Xcode 26 的 Mac 上从项目根目录更新资源：

```sh
mkdir -p build/mac-icon-catalog
xcrun actool packaging/macos/Icon.icon --compile build/mac-icon-catalog --app-icon Icon --output-partial-info-plist build/mac-icon-catalog/Info.plist --target-device mac --minimum-deployment-target 26.0 --platform macosx
cp build/mac-icon-catalog/Assets.car packaging/macos/Assets.car
```

安装包和 `.sha256` 校验文件输出到 `dist/`，不会自动上传。打包时排除本地配置、备份、第三方字体和未使用的表情包，并保留随附许可文件。

已从独立源码目录完成依赖安装、构建、启动和 arm64 DMG 验证。**Intel 硬件、另一台全新 Mac 及最低支持系统尚未完成实机验收。** 具体测试范围见 [全新目录验证记录](packaging/CLEAN_INSTALL_VERIFICATION.md)。

项目维护者可用 `npm run release:source` 生成不带旧 Git 历史、截图和实验文件的发布源码快照。详情见 [发布检查清单](RELEASE_CHECKLIST.md)。

## 隐私与安全

- hooks 只记录事件名、截断后的会话 ID、时间和错误标记，不保存提示词、工具输入输出或凭证。
- 本地状态服务只监听 `127.0.0.1`，使用每次启动随机生成的访问凭证，不提供公网服务。
- 渲染窗口启用沙箱和上下文隔离，限制页面跳转及接口调用来源。
- 项目不附带个人账号配置；Usage 使用本机 Codex 登录状态查询。

## 致谢与许可

感谢 **[PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet)** 提供原项目代码、动画、图标及素材处理工具。本项目在其基础上增加 macOS 独立运行和 Codex 适配。

- **代码**：采用 MIT，保留原作者版权声明，见 [LICENSE](LICENSE)。
- **上游动画、提示词、源视频**：作者允许开源使用、禁止商用，不能将它们视为 MIT 素材。介绍、展示或分发衍生作品时，请附上原作者仓库链接。
- DSWhale 的应用和托盘图标取自用户提供的插画。另有 8 张配套图标来自 PC2005-cloud/dsh-pet。来源与授权范围见 [素材许可](ASSET_LICENSE.md)。
- **Electron／Chromium 等第三方组件**：按各自许可证分发，见 [第三方声明](THIRD_PARTY_NOTICES.md)。

根目录的 MIT LICENSE 不会替代第三方素材或组件的许可条款。
