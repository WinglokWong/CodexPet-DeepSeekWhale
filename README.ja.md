# DSWhale

<img align="right" src="packaging/codex-pet.png" alt="DSWhale のアイコン" width="80">

[简体中文](README.md) · **日本語** · [English (US)](README.en.md)

DSWhale は macOS と Windows で動くデスクトップペットです。画面の端を走ったり、カニ歩きをしたりするペットを、ドラッグで好きな場所に移せます。Codex と連携すると、作業の進み具合や利用枠の残りを吹き出しで確認できます。

[macOS 版 v0.2.16](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/tag/v0.2.16) · [Windows 版 v0.2.14](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/tag/v0.2.14)

<img src="docs/images/codex-pet-preview.png" width="640" alt="中国語のタスク状態と英語の利用枠を吹き出しで表示するペット">

*ベースになった macOS 版の画面です。画像内のアプリ名は旧名称で、タスク状態と利用枠は表示例です。*

## ダウンロードとインストール

ペットだけで遊ぶ場合は、下のファイルひとつで始められます。Node.js、DSH、Codex アカウントや API キーの準備は不要です。

| お使いの環境 | ダウンロード | 起動方法 |
| --- | --- | --- |
| Apple シリコン搭載 Mac（macOS 12 以降） | [DMG · arm64](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.16/CodexPet-DeepSeekWhale-0.2.16-mac-arm64.dmg) | DMG を開き、`DSWhale.app` を「アプリケーション」にコピーして、そこから起動します。 |
| Intel 搭載 Mac（macOS 12 以降） | [DMG · x64](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.16/CodexPet-DeepSeekWhale-0.2.16-mac-x64.dmg) | 同じ手順で「アプリケーション」から起動します。 |
| Windows 10／11（Intel・AMD の x64） | [ポータブル ZIP · x64](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/releases/download/v0.2.14/CodexPet-DeepSeekWhale-0.2.14-win-x64.zip) | 長く使う場所に ZIP をすべて展開し、`DSWhale` フォルダーの `DSWhale.exe` を開きます。 |

Mac の種類はアップルメニューの「この Mac について」で確認できます。起動すると Dock とメニューバーの両方に DSWhale が表示されます。Windows の操作メニューはタスクバーの通知領域にあります。

<details>
<summary>ファイルの確認と旧版からの更新</summary>

リリースページには、各ファイルと同じ名前の `.sha256` があります。Mac では `shasum -a 256`、Windows では PowerShell の `Get-FileHash` で照合できます。macOS 版はアドホック署名で、Developer ID 署名と Apple の公証は受けていません。Windows 版は未署名です。起動時の案内や照合手順は同梱の説明にあります。[macOS の説明（中国語）](packaging/安装说明.txt) · [Windows の説明（中国語）](packaging/Windows-使用说明.txt)

旧版の Codex Pet から更新する場合は、旧版の「ログイン時に起動」をオフにして終了し、DSWhale を起動します。ペットの設定は引き継がれます。自動起動を使っていた場合は新しいメニューで有効にし、タスク連携を使っていた場合は新しいアプリのパスで再設定してください。

</details>

## 基本操作

| やりたいこと | 操作 |
| --- | --- |
| ペットの位置を変える | ペットをドラッグします。「その場に固定」をオンにすると、自動移動だけを止められます。 |
| アクション、サイズ、向きや言語を選ぶ | ペットを右クリックします。メニューバーや通知領域のアイコンからも同じメニューが開きます。 |
| ペットがほかのウインドウに隠れるのを防ぐ | 「ウインドウの重なり」→「常に最前面」を選びます。通常の重なり順にも戻せます。 |
| 利用枠を見る | Codex にログインした状態でペットをクリックします。 |
| 次回のログイン時に起動する／今すぐ終了する | メニューの「ログイン時に起動」または「DSWhale を終了」を選びます。 |

サイズ、向き、固定、ウインドウの重なり、言語は次回の起動時にも引き継がれます。向きを固定しても、走る方向やカニ歩きの方向は個別に選べます。メニューと吹き出しは日本語・簡体字中国語・英語（米国）に対応します。動画に描き込まれた文字は元の言語のままです。

## Codex との連携（任意）

**利用枠の確認**には、インストールしてログイン済みの Codex が必要です。Windows ではデスクトップ版 Codex に同梱の CLI も自動検出します。デスクトップから Codex を起動している場合は、ペットを右クリックし、「Codex CLI のパス」→「Codex のアプリまたはショートカットを選択…」から普段使うアプリまたはショートカットを選べます。DSWhale は CLI を確認して選択を保存します。ペットをクリックすると、アカウントが提供する短期・週間の残量と、現地時刻でのリセット日時が約 12 秒間表示されます。読み取り専用の `account/rateLimits/read` を使い、照会結果は 30 秒間再利用します。この操作にタスク用の hooks は不要です。

**タスク状態を表示する**には、Codex のイベントをペットに伝える hooks を設定します。

1. ペットを右クリックし、「Codex タスク連携を設定」を選びます。ソース版ではリポジトリのルートで `npm run hooks:install` を実行します。
2. hooks 対応の Codex CLI で `/hooks` を開き、ペットの項目が目的のアプリを指していることを確認して信頼します。
3. タスクを開始または再開します。メッセージ送信で思考中、ツール実行で作業中、ターン終了で完了の吹き出しが表示されます。

状態が変わらないときは「Codex 連携を確認」を開きます。CLI の検出、hooks の設定、信頼状態、今回の起動後のイベント受信を読み取り専用で確認できます。すべての hooks が設定されると、設定用のメニュー項目は自動で隠れます。

<details>
<summary>hooks の保存先とイベント表示の読み方</summary>

設定は macOS では `~/.codex/hooks.json`、Windows では `%USERPROFILE%\.codex\hooks.json` にあります。`CODEX_HOME` が設定されている場合はその直下の `hooks.json` を使用します。インストーラーは変更前に既存の設定をバックアップし、他のツールの項目を残します。ペット用は 10 種類のイベントに各 1 件です。同じ設定で再実行しても件数は増えません。アプリやソースを移動したとき、またはソース版で Node.js のパスを変えたときは、設定をやり直して `/hooks` で新しいパスを確認してください。

権限リクエストの処理中という表示には Codex の自動審査も含まれます。コンテキストの圧縮中は整理中と表示されます。完了表示はそのターンの終了を示します。中断やセッション終了のあと、ほかのセッションが動いていれば作業中の表示が続くことがあります。届くイベントは Codex のクライアントやバージョンにより異なり、デスクトップアプリでの全イベントの発生は未検証です。

</details>

## トラブルシューティングとデータ

| 症状 | 確認すること |
| --- | --- |
| ペットをクリックしても利用枠が出ない | Windows では「Codex CLI のパス」で使用中の CLI を確認できます。見つからない場合は、Codex のアプリ、ショートカット、またはネイティブ版の `codex.exe` を選んでください。検出済みの場合はログイン状態を確認します。 |
| 利用枠は出るのにタスク状態が変わらない | 「Codex 連携を確認」で設定と信頼状態を確認し、新しいタスクを実行してイベントが届くか確かめます。Windows ネイティブ版と WSL 内の Codex は別々の設定を使用します。 |
| ログイン後にペットが見当たらない | Mac は「アプリケーション」、Windows は ZIP の展開先から起動します。アプリを移動した場合は「ログイン時に起動」を設定し直します。 |

<details>
<summary>設定の保存先とアンインストール</summary>

| 起動方法 | 設定と実行時データ |
| --- | --- |
| macOS アプリ | `~/Library/Application Support/Codex Pet/` |
| Windows ポータブル版 | `%APPDATA%\Codex Pet` |
| ソース版 | プロジェクト内の `.pet-state/`。表示設定はその中の `chromium/` |

hook のイベントファイルは各データディレクトリの `events/` にあります。macOS の自動起動設定は `~/Library/LaunchAgents/local.codex-pet.autostart.plist`、自動起動時のログはデータディレクトリの `autostart.log` にあります。

削除する前に「ログイン時に起動」をオフにしてペットを終了し、アプリ、展開フォルダー、またはソースディレクトリを削除します。タスク連携も外す場合は、`hooks.json` からペットを指す項目だけを削除してください。設定を残すか、データディレクトリごと削除するかは選べます。

</details>

## ソースからの起動とビルド

**Node.js 24 系と npm** を推奨します。本リポジトリをクローンするかソース ZIP を展開し、`package.json` と `codex-pet/` があるルートディレクトリで作業します。初回の依存関係の取得にはインターネット接続が必要です。

```sh
npm ci
npm ci --prefix dsh-pet/dsh-pet --ignore-scripts --legacy-peer-deps --include=dev
npm --prefix dsh-pet/dsh-pet run build:desktop-core
```

<details>
<summary>ソースから起動する</summary>

macOS のターミナルで実行します。

```sh
DSH_HOME="$PWD/.runtime" npm --prefix dsh-pet/dsh-pet run ensure:electron
npm start
```

Windows の PowerShell で実行します。

```powershell
$env:DSH_HOME = Join-Path $PWD '.runtime'
npm --prefix dsh-pet/dsh-pet run ensure:electron
npm start
```

Electron はプロジェクトの `.runtime/electron/` に配置されます。起動中はターミナルを開いたままにし、終了するときは `Ctrl+C` を押します。macOS では依存関係の準備後に `Start Codex Pet.command` からも起動できます。Electron、rolldown、shared-core.js の不足が表示された場合は、依存関係のインストール、共有スクリプトのビルド、Electron の取得を順に確認してください。

</details>

<details>
<summary>テストと配布パッケージの作成</summary>

| 目的 | ルートディレクトリで実行するコマンド |
| --- | --- |
| 回帰テスト | `npm test` |
| Windows x64 ZIP の作成（Windows／macOS） | `npm run package:win` |
| macOS の両アーキテクチャの DMG 作成（macOS 上で実行） | `npm run package:mac` |
| Mac のいずれか一方だけ作成 | `npm run package:mac -- arm64` または `npm run package:mac -- x64` |

配布ファイルと同名の `.sha256` は `dist/` に出力されます。v0.2.14 は Apple シリコンの実機で Dock とメニューバーを確認済みです。Windows x64 では、展開したアプリでデスクトップのショートカット検出、公式 Codex CLI との通信、トレイとアニメーション再生を確認しました。Intel 版はアーキテクチャと署名を確認済みで、Intel Mac 実機での検証は未実施です。[Windows での検証記録](https://github.com/WinglokWong/CodexPet-DeepSeekWhale/actions/runs/46799356582)

</details>

<details>
<summary>メンテナー向けの手順</summary>

公開用のソース一式は `npm run release:source` で作成できます。macOS 26 の白背景アイコンの元データは `packaging/macos/Icon.icon`、従来の macOS 用アイコンは `packaging/codex-pet.icns` です。通常のパッケージ化にはコンパイル済みのアイコンを使用します。Icon Composer で編集した場合は、Xcode 26 を使ってリポジトリのルートで次を実行します。

```sh
mkdir -p build/mac-icon-catalog
xcrun actool packaging/macos/Icon.icon --compile build/mac-icon-catalog --app-icon Icon --output-partial-info-plist build/mac-icon-catalog/Info.plist --target-device mac --minimum-deployment-target 26.0 --platform macosx
cp build/mac-icon-catalog/Assets.car packaging/macos/Assets.car
```

[クリーン環境での検証記録（中国語）](packaging/CLEAN_INSTALL_VERIFICATION.md) · [リリースチェックリスト（中国語）](RELEASE_CHECKLIST.md)

</details>

## プライバシー

タスク連携で保存するのは、イベント名、最大 200 文字のセッション ID、時刻、エラーの有無です。プロンプト、ツールの入出力や認証情報はイベントファイルに含めません。利用枠の照会には手元の Codex のログイン状態を使用します。

状態を配信するサービスはこのコンピューターの `127.0.0.1` で待ち受け、起動ごとに新しいアクセストークンを生成します。描画ウインドウはサンドボックスとコンテキスト分離を使い、ページ移動と呼び出し元を制限しています。

## クレジットとライセンス

DSWhale は vibe coding で制作したコミュニティプロジェクトです。Codex 連携と macOS 版のベースは [Lucifer-962301/CodexPet-DSH-macOS](https://github.com/Lucifer-962301/CodexPet-DSH-macOS)、ペットのアニメーションと元のコードは [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet) に由来します。OpenAI・DeepSeek の非公式プロジェクトです。

- **コード**は MIT ライセンスで、元の著作権表示を保持しています。[LICENSE](LICENSE)
- **上流のアニメーション、プロンプト、元動画**はオープンソースでの利用が認められ、商用利用は禁止されています。派生作品の紹介・展示・配布時には原作者のリポジトリへのリンクを掲載してください。[PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet)
- **アプリとトレイのアイコン**にはユーザー提供のイラストを使用しています。原作者とライセンスは未記載です。ほかに上流由来のアイコンが 8 点あり、その利用条件は個別に明記されていません。[素材ライセンス（中国語）](ASSET_LICENSE.md)
- **Electron、Chromium などの同梱ソフトウェア**には、それぞれのライセンスが適用されます。[第三者に関する表示（中国語）](THIRD_PARTY_NOTICES.md)
