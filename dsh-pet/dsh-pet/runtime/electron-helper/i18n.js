// Shared by Electron main and renderer; animation identifiers are never translated.
(function (root) {
  const translations = {
    "Codex CLI 路径": ["Codex CLI のパス", "Codex CLI Path"],
    "选择 Codex 程序或快捷方式…": ["Codex のアプリまたはショートカットを選択…", "Choose Codex App or Shortcut…"],
    "查看当前路径…": ["現在のパスを表示…", "Show Current Path…"],
    "恢复自动查找": ["自動検出に戻す", "Use Automatic Discovery"],
    "已恢复自动查找": ["自動検出に戻しました", "Automatic discovery restored"],
    "Windows 程序和快捷方式": ["Windows アプリとショートカット", "Windows apps and shortcuts"],
    "未在所选位置找到可用的 Codex CLI": ["選択した場所に使用可能な Codex CLI が見つかりません", "No usable Codex CLI found at the selected location"],
    "请选择 Codex 桌面程序、它的快捷方式或原生 codex.exe。": ["Codex デスクトップアプリ、そのショートカット、または Windows ネイティブ版の codex.exe を選んでください。", "Choose the Codex desktop app, its shortcut, or the native codex.exe."],
    "已保存 Codex CLI 路径": ["Codex CLI のパスを保存しました", "Codex CLI path saved"],
    "无法设置或读取 Codex 路径": ["Codex のパスを設定または取得できません", "Unable to set or read the Codex path"],
    "未找到 Windows 版 Codex CLI": ["Windows 版 Codex CLI が見つかりません", "Windows Codex CLI not found"],
    "已找到 Codex，但无法启动": ["Codex は見つかりましたが、起動できません", "Codex was found but could not start"],
    "Codex 路径": ["Codex のパス", "Codex Path"],
    "在“Codex CLI 路径”中选择 Codex 程序或快捷方式": ["「Codex CLI のパス」で Codex アプリまたはショートカットを選んでください", "Choose the Codex app or its shortcut under Codex CLI Path"],
"检查 Codex 联动": ["Codex 連携を確認", "Check Codex Connection"],"Codex 联动检查": ["Codex 連携チェック", "Codex Connection Check"],"Codex：已找到": ["Codex：検出済み", "Codex: found"],"Codex：未找到可执行程序": ["Codex：実行ファイルが見つかりません", "Codex: executable not found"],"Hooks：已安装": ["Hooks：設定済み", "Hooks: installed"],"Hooks：安装不完整": ["Hooks：設定が不完全です", "Hooks: incomplete"],"Hooks：未安装或路径已变化": ["Hooks：未設定またはパス変更", "Hooks: missing or path changed"],"Hooks：配置无法读取": ["Hooks：設定を読み取れません", "Hooks: cannot read configuration"],"信任：已确认": ["信頼：確認済み", "Trust: confirmed"],"信任：请在 /hooks 中审核": ["信頼：/hooks で確認してください", "Trust: review in /hooks"],"信任：暂时无法确认": ["信頼：現在確認できません", "Trust: could not verify"],"Hooks：发现重复条目": ["Hooks：重複あり", "Hooks: duplicate entries"],"事件：本地服务检查失败": ["イベント：ローカルサービス応答なし", "Events: local service unavailable"],"事件：本次启动已收到": ["イベント：今回の起動後に受信済み", "Events: received since launch"],"事件：本次启动尚未收到": ["イベント：今回の起動後は未受信", "Events: none since launch"],"请先安装 Codex，再重试": ["Codex をインストールして再試行", "Install Codex, then retry"],"请重新安装任务联动": ["タスク連携を再設定してください", "Reinstall task hooks"],"请检查 hooks 配置文件": ["hooks 設定ファイルを確認", "Check the hooks configuration"],"请在 Codex CLI 检查 /hooks": ["Codex CLI の /hooks を確認", "Check /hooks in Codex CLI"],"请新建任务，执行后再检查": ["新しいタスクを実行して再確認", "Run a new task, then check again"],"检查失败，请稍后重试": ["確認に失敗しました。再試行してください", "Check failed. Please try again"],
  "语言": [
    "言語",
    "Language"
  ],
  "打开 Codex": [
    "Codex を開く",
    "Open Codex"
  ],
  "大小": [
    "サイズ",
    "Size"
  ],
  "迷你": [
    "極小",
    "Tiny"
  ],
  "小": [
    "小",
    "Small"
  ],
  "标准": [
    "標準",
    "Standard"
  ],
  "大": [
    "大",
    "Large"
  ],
  "超大": [
    "特大",
    "Extra Large"
  ],
  "朝向": [
    "向き",
    "Facing"
  ],
  "自动转向": [
    "自動",
    "Automatic"
  ],
  "固定朝左": [
    "左向き",
    "Face Left"
  ],
  "固定朝右": [
    "右向き",
    "Face Right"
  ],
  "固定在原地": [
    "その場に固定",
    "Stay in Place"
  ],
  "开机自启": [
    "ログイン時に起動",
    "Launch at Login"
  ],
  "安装 Codex 任务联动": [
    "Codex タスク連携を設定",
    "Set Up Codex Task Integration"
  ],
  "窗口层级": [
    "ウインドウの重なり",
    "Window Level"
  ],
  "始终置顶": [
    "常に最前面",
    "Always on Top"
  ],
  "普通层级（可被遮挡）": [
    "通常（他のウインドウを優先）",
    "Normal (Can Be Covered)"
  ],
  "回到初始位置": [
    "初期位置に戻す",
    "Reset Position"
  ],
  "退出 DSWhale": [
    "DSWhale を終了",
    "Quit DSWhale"
  ],
  "动作": [
    "アクション",
    "Actions"
  ],
  "待机": [
    "待機",
    "Idle"
  ],
  "转向": [
    "方向転換",
    "Turning"
  ],
  "拖拽": [
    "ドラッグ",
    "Dragging"
  ],
  "点击回应": [
    "クリックの反応",
    "Click Reactions"
  ],
  "移动": [
    "移動",
    "Movement"
  ],
  "小动作": [
    "しぐさ",
    "Gestures"
  ],
  "玩耍": [
    "遊び",
    "Play"
  ],
  "吃什么": [
    "食べ物",
    "Food"
  ],
  "时节": [
    "季節",
    "Seasonal"
  ],
  "文字": [
    "文字入り",
    "Text Animations"
  ],
  "余额档位": [
    "残高",
    "Balance"
  ],
  "碎碎念": [
    "ひとりごと",
    "Chatter"
  ],
  "工作状态": [
    "作業状態",
    "Work Status"
  ],
  "正在安装任务联动…": [
    "タスク連携を設定中…",
    "Setting up task integration…"
  ],
  "任务联动已安装": [
    "タスク連携を設定しました",
    "Task integration installed"
  ],
  "请在 Codex CLI 的 /hooks 中审核并信任": [
    "Codex CLI の /hooks で確認し、信頼してください",
    "Review and trust in Codex CLI /hooks"
  ],
  "然后新建或恢复任务": [
    "その後、タスクを開始または再開してください",
    "Then start or resume a task"
  ],
  "任务联动安装失败": [
    "タスク連携の設定に失敗しました",
    "Task integration setup failed"
  ],
  "任务联动安装失败，请重试": [
    "設定に失敗しました。再試行してください",
    "Setup failed. Please try again"
  ],
  "任务联动仅在安装版中提供": [
    "タスク連携はインストール版のみ対応",
    "Task integration requires the installed app"
  ],
  "正在读取…": [
    "読み込み中…",
    "Loading…"
  ],
  "暂时无法读取，请稍后再试": [
    "読み込めません。後でもう一度お試しください",
    "Unable to load. Please try again later"
  ],
  "无法更改开机自启": [
    "ログイン時の起動設定を変更できません",
    "Unable to change launch at login"
  ],
  "暂无额度数据": [
    "使用量データがありません",
    "No usage data available"
  ],
  "当前账户暂无可用额度窗口": [
    "このアカウントの使用量枠はありません",
    "No usage windows available for this account"
  ],
  "读取超时，请稍后重试": [
    "読み込みがタイムアウトしました",
    "Loading timed out. Please try again"
  ],
  "无法启动 Codex，请检查安装": [
    "Codex を起動できません。インストールを確認してください",
    "Unable to start Codex. Check the installation"
  ],
  "Codex 连接已断开": [
    "Codex との接続が切れました",
    "Codex disconnected"
  ],
  "Codex 连接失败": [
    "Codex に接続できません",
    "Unable to connect to Codex"
  ],
  "读取失败，请确认 Codex 已登录": [
    "読み込みに失敗しました。Codex にログインしてください",
    "Loading failed. Check that Codex is signed in"
  ],
  "待机呼吸休闲": [
    "リラックス",
    "Relaxed Breathing"
  ],
  "东张西望": [
    "きょろきょろ",
    "Looking Around"
  ],
  "被鼠标拖拽悬空反馈": [
    "つまみ上げられる",
    "Picked Up"
  ],
  "点击回应-开心跃动": [
    "喜んで跳ねる",
    "Happy Bounce"
  ],
  "点击回应-害羞惊讶": [
    "照れてびっくり",
    "Shy Surprise"
  ],
  "点击回应-傲娇生气": [
    "すねる",
    "Pouting"
  ],
  "点击回应-挠痒咯咯笑": [
    "くすぐられて笑う",
    "Ticklish Giggle"
  ],
  "点击回应-元气挥手": [
    "元気に手を振る",
    "Cheerful Wave"
  ],
  "螃蟹走路": [
    "カニ歩き",
    "Crab Walk"
  ],
  "原地漂浮踏步": [
    "浮かんで足踏み",
    "Floating Steps"
  ],
  "奔跑": [
    "走る",
    "Run"
  ],
  "悠闲哼歌": [
    "鼻歌",
    "Humming"
  ],
  "超大伸懒腰": [
    "大きく伸びる",
    "Big Stretch"
  ],
  "原地敲击桌面互动": [
    "机をたたく",
    "Tapping the Desk"
  ],
  "原地重力下蹲压缩": [
    "しゃがむ",
    "Squatting"
  ],
  "哈欠连天": [
    "あくび",
    "Yawning"
  ],
  "原地小憩沉眠": [
    "居眠り",
    "Napping"
  ],
  "女仆屈膝礼仪": [
    "お辞儀",
    "Curtsy"
  ],
  "被吓一跳": [
    "びっくり",
    "Startled"
  ],
  "小幅度原地360度旋转展示": [
    "くるっと回る",
    "Spin Around"
  ],
  "偷吃零食被抓住": [
    "つまみ食いがばれる",
    "Caught Snacking"
  ],
  "用鲸鱼尾巴拍打地面": [
    "クジラの尾でたたく",
    "Whale Tail Slap"
  ],
  "打瞌睡被惊醒": [
    "居眠りから目覚める",
    "Startled Awake"
  ],
  "照镜子": [
    "鏡を見る",
    "Looking in a Mirror"
  ],
  "整体换装试色": [
    "着せ替え",
    "Trying Outfits"
  ],
  "轻快记录": [
    "メモを取る",
    "Taking Notes"
  ],
  "写代码": [
    "コードを書く",
    "Coding"
  ],
  "摇扇纳凉": [
    "扇子で涼む",
    "Fanning"
  ],
  "晨间刷牙": [
    "歯磨き",
    "Brushing Teeth"
  ],
  "原地专心玩魔方": [
    "ルービックキューブ",
    "Rubik’s Cube"
  ],
  "原地蹲下玩玩具汽车": [
    "ミニカーで遊ぶ",
    "Toy Car"
  ],
  "鲸鱼吐泡泡特效": [
    "クジラの泡",
    "Whale Bubbles"
  ],
  "原地跳跃抓碎头顶物品": [
    "跳んで物をつかむ",
    "Jump and Grab"
  ],
  "玩游戏气急败坏": [
    "ゲームで悔しがる",
    "Gaming Frustration"
  ],
  "玩水枪": [
    "水鉄砲",
    "Water Pistol"
  ],
  "小提琴演奏": [
    "バイオリン",
    "Playing Violin"
  ],
  "蓝鲸现世": [
    "シロナガスクジラ登場",
    "Blue Whale Appears"
  ],
  "优雅女仆舞": [
    "優雅なダンス",
    "Elegant Maid Dance"
  ],
  "轻快摇摆舞": [
    "スイングダンス",
    "Swing Dance"
  ],
  "可爱宅舞": [
    "かわいいダンス",
    "Cute Dance"
  ],
  "吹气球": [
    "風船をふくらます",
    "Blowing a Balloon"
  ],
  "动物环绕": [
    "動物に囲まれる",
    "Animal Friends"
  ],
  "放风筝": [
    "凧揚げ",
    "Flying a Kite"
  ],
  "拆礼物": [
    "プレゼントを開ける",
    "Opening a Gift"
  ],
  "变鸽子": [
    "ハトの手品",
    "Dove Magic"
  ],
  "扑克魔术": [
    "カードマジック",
    "Card Trick"
  ],
  "抽陀螺": [
    "こま回し",
    "Spinning a Top"
  ],
  "吹笛子": [
    "笛を吹く",
    "Playing Flute"
  ],
  "蝴蝶蜜蜂环绕头顶开花": [
    "蝶と蜂と花",
    "Butterflies, Bees and Flowers"
  ],
  "撸猫": [
    "猫をなでる",
    "Petting a Cat"
  ],
  "凭空生花": [
    "花のマジック",
    "Flower Magic"
  ],
  "骑木马": [
    "木馬に乗る",
    "Rocking Horse"
  ],
  "三球抛接": [
    "ジャグリング",
    "Juggling"
  ],
  "踢毽子": [
    "羽根蹴り",
    "Shuttlecock Kicking"
  ],
  "下五子棋": [
    "五目並べ",
    "Playing Gomoku"
  ],
  "荡秋千": [
    "ブランコ",
    "Swinging"
  ],
  "吃白饭": [
    "ご飯を食べる",
    "Eating Rice"
  ],
  "大口吃零食": [
    "おやつをほおばる",
    "Munching Snacks"
  ],
  "吃Token": [
    "トークンを食べる",
    "Eating Tokens"
  ],
  "吃早餐": [
    "朝ご飯",
    "Breakfast"
  ],
  "吃午餐": [
    "昼ご飯",
    "Lunch"
  ],
  "吃晚餐": [
    "晩ご飯",
    "Dinner"
  ],
  "吃冰淇淋融化": [
    "溶けるアイス",
    "Melting Ice Cream"
  ],
  "吃大闸蟹": [
    "カニを食べる",
    "Eating Crab"
  ],
  "吃糖葫芦": [
    "タンフールー",
    "Candied Hawthorn"
  ],
  "吃长寿面": [
    "長寿麺",
    "Longevity Noodles"
  ],
  "吃西瓜": [
    "スイカ",
    "Watermelon"
  ],
  "涮火锅": [
    "火鍋",
    "Hot Pot"
  ],
  "被落叶淹没": [
    "落ち葉に埋もれる",
    "Buried in Leaves"
  ],
  "中秋赏月吃月饼": [
    "お月見と月餅",
    "Mooncakes and Moon Gazing"
  ],
  "堆雪人": [
    "雪だるま",
    "Building a Snowman"
  ],
  "放烟花": [
    "花火",
    "Fireworks"
  ],
  "吃粽子": [
    "ちまき",
    "Eating Zongzi"
  ],
  "吃年糕": [
    "年糕を食べる",
    "Rice Cake"
  ],
  "吃青团": [
    "草団子",
    "Green Rice Balls"
  ],
  "吃腊八粥": [
    "臘八粥",
    "Laba Porridge"
  ],
  "吃重阳糕": [
    "重陽糕",
    "Double Ninth Cake"
  ],
  "收红包": [
    "お年玉を受け取る",
    "Red Envelope"
  ],
  "写福字": [
    "福の字を書く",
    "Writing Fortune"
  ],
  "穿针乞巧": [
    "七夕の針通し",
    "Threading a Needle"
  ],
  "舞狮头": [
    "獅子舞",
    "Lion Dance"
  ],
  "讨糖南瓜灯": [
    "ハロウィーン",
    "Trick or Treat"
  ],
  "插茱萸赏菊": [
    "菊を楽しむ",
    "Chrysanthemum Viewing"
  ],
  "放河灯": [
    "灯籠流し",
    "Floating Lanterns"
  ],
  "萌化小幽灵": [
    "かわいいお化け",
    "Cute Ghost"
  ],
  "装点圣诞树": [
    "クリスマスツリー",
    "Decorating a Christmas Tree"
  ],
  "放孔明灯": [
    "天灯を飛ばす",
    "Sky Lantern"
  ],
  "吃汤圆": [
    "湯円",
    "Sweet Rice Balls"
  ],
  "吃饺子": [
    "餃子",
    "Dumplings"
  ],
  "是啊，吃什么": [
    "何を食べよう",
    "What to Eat?"
  ],
  "深度思考碎碎念": [
    "考えながらつぶやく",
    "Thinking Aloud"
  ],
  "余额-钱袋满溢": [
    "満杯の財布",
    "Overflowing Wallet"
  ],
  "余额-金袋叮当": [
    "お金がじゃらじゃら",
    "Jingling Coins"
  ],
  "余额-钱袋如常": [
    "いつもの財布",
    "Steady Balance"
  ],
  "余额-数金皱眉": [
    "お金を数えて心配",
    "Counting Coins"
  ],
  "余额-袋空如洗": [
    "空っぽの財布",
    "Empty Wallet"
  ],
  "余额-分文不剩": [
    "一文無し",
    "No Coins Left"
  ],
  "碎碎念-擦桌碎碎念": [
    "机を拭きながらつぶやく",
    "Chattering While Cleaning"
  ],
  "碎碎念-发呆碎碎念": [
    "ぼんやりつぶやく",
    "Daydreaming Chatter"
  ],
  "碎碎念-对屏碎碎念": [
    "画面に話しかける",
    "Talking to the Screen"
  ],
  "工作状态-思考冒泡": [
    "考え中",
    "Thinking Bubbles"
  ],
  "工作状态-忙碌点按": [
    "忙しく操作",
    "Busy Tapping"
  ],
  "工作状态-清点归档": [
    "整理する",
    "Sorting and Filing"
  ],
  "工作状态-原地踱步张望": [
    "足踏みして見回す",
    "Pacing and Looking Around"
  ],
  "工作状态-雀跃庆祝": [
    "喜んでお祝い",
    "Celebrating"
  ],
  "工作状态-垂头叹气冒汗": [
    "ため息",
    "Sighing"
  ]
};
  // Stable message IDs: independent of animation names and source-language copy.
  const messages = {
  "status.thinking": [
    "Codex 正在思考…",
    "Codex が考えています…",
    "Codex is thinking…"
  ],
  "status.working": [
    "Codex 正在工作…",
    "Codex が作業しています…",
    "Codex is working…"
  ],
  "status.waiting": [
    "Codex 正在处理权限请求…",
    "Codex が権限リクエストを処理中…",
    "Codex is processing a permission request…"
  ],
  "status.result": [
    "Codex 正在整理上下文…",
    "Codex がコンテキストを整理中…",
    "Codex is organizing context…"
  ],
  "status.success": [
    "这一轮完成啦！",
    "このターンが完了しました！",
    "This turn is complete!"
  ],
  "status.error": [
    "工具执行遇到问题",
    "ツール実行中に問題が発生しました",
    "A tool ran into a problem"
  ]
};
  const locales = ['zh-CN', 'ja', 'en-US'];
  const normalize = locale => locales.includes(locale) ? locale : 'zh-CN';
  function translate(text, locale) {
    text = String(text ?? '');
    locale = normalize(locale);
    if (locale === 'zh-CN') return text;
    const match = text.match(/^(✓ )?(.*?)( · [\d.]+%)?$/);
    const legacyMessage = Object.values(messages).find(values => values[0] === match[2]);
    const translated = legacyMessage?.[locales.indexOf(locale)] ?? translations[match[2]]?.[locale === 'ja' ? 0 : 1];
    return translated ? (match[1] || '') + translated + (match[3] || '') : text;
  }
  function message(key, locale, fallback = '') {
    return Object.hasOwn(messages, key || '')
      ? messages[key][locales.indexOf(normalize(locale))]
      : translate(fallback, locale);
  }
  function menu(nodes, locale) {
    return nodes.map(node => ({ ...node, label: translate(node.label, locale),
      ...(node.children ? { children: menu(node.children, locale) } : {}) }));
  }
  const api = { locales, normalize, translate, message, menu };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PetI18n = api;
})(globalThis);
