# UI/UX 仕様

本仕様は、個人用 Orca カスタマイズにおける画面構造、配色、コンポーネント、操作体系を定義する。システム全体のモジュール構成や型契約は [architecture-and-phases.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/architecture-and-phases.md) に従う。

---

## §1 色・面・枠線・共通部品

### 1.1 3 段階の無彩色チャコール面とトークン構成

Dark テーマ（組み込み Dark）において、面の明度を 3 段階の無彩色チャコールで階層化する。プラグインテーマはインラインスタイルで変数を上書きするため使用しない。

| 階層の役割                                         | 値        | 主な対応 CSS トークン                                                                                                                                                       |
| -------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| キャンバス（主会話・編集領域・タブバー）           | `#141414` | `--background`, `--editor-surface`, `--tab-bar`, `--primary-foreground`, `--sidebar-primary-foreground`                                                                     |
| サイドバー・右ペイン・カード・浮動面・ユーザー発言 | `#191919` | `--sidebar`, `--worktree-sidebar`, `--card`, `--popover`, `--chat-user-message`, `--floating-surface` (`rgb(25 25 25 / 0.97)`), `--dialog-surface` (`rgb(25 25 25 / 0.98)`) |
| 入力欄・選択行・補助ボタン面                       | `#222222` | `--secondary`, `--muted`, `--accent`, `--sidebar-accent`, `--worktree-sidebar-accent`, `--chat-composer-base`                                                               |

文字色と補助要素のトークンは次の値を基準とする。

- 主文字: `--foreground: #eaeaea`、`--primary: #eaeaea`
- 補助文字: `--muted-foreground: #a0a0a0`、`--chat-muted-foreground: #949494`
- フォーカス輪郭: `--ring: #5c5c5c`、`--sidebar-ring: #5c5c5c`
- 分割境界の強調: `--split-divider: #2a2a2a`、`--split-divider-hover: #3a3a3a`
- チャット面混合比率: `--chat-canvas-mix: 0%`、`--chat-composer-mix: 0%`
- 状態・差分色の維持: `--destructive`、`--status-warning`、`--status-success`、diff・git 関連の色、およびライトテーマ（`:root`）は [main.css](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/assets/main.css#L257-L656) の上流定義を維持する。

### 1.2 枠線の制約

境界線に使用するトークンは次の 2 種のみに限定する。

1. `--app-surface-divider`（ペイン境目とセクション区切り。実トークンは `--border`, `--sidebar-border`, `--worktree-sidebar-border` に `rgb(255 255 255 / 0.06)` で適用）
2. `--surface-border`（入力欄と浮動入力・フォーカス外枠。実トークンは `--input` に `rgb(255 255 255 / 0.1)` で適用）

メッセージカード枠、変更ファイルカード枠、汎用ホバー枠は配置しない。ホバーと選択は面色（`#222222` 等）の変化で表し、キーボードフォーカスのみ輪郭（`--ring`）を表示する。

### 1.3 共通部品の寸法統一と装飾の排除

`components/ui` 配下の基本コントロールは平坦な見た目へ統一する。

- **寸法基準**: メニュー項目や標準ボタン・検索行などの通常高さを `28px`、小サイズ操作を `24px`、単一行テキスト入力欄（`input.tsx` / `textarea.tsx`）を `32px`、プログレスバー（`progress.tsx`）の既定高さを `3px` にそろえる。
- **装飾の排除**: `shadow-*` による影、`backdrop-blur-*` によるぼかし、グラデーション、`tooltip.tsx` の矢印を置かない。浮遊面は `bg-popover` と 1px の `border-border` のみで構成する。
- **公開 API の維持**: 差し替える `components/ui` 20 ファイルは、上流と同じエクスポート名およびバリアント名を保持する。

### 1.4 モーション配慮

`prefers-reduced-motion: reduce` が有効な環境では、段階回転スピナーやプログレス変化のアニメーションを停止し、静的なマークおよび即時値更新へ切り替える。

---

## §2 外殻と上部ヘッダ（44px）

### 2.1 1 行ヘッダの構成

ウィンドウ最上部のタイトルバーは高さ `44px` の 1 行構成とし、次の要素を左から配置する。

1. 左サイドバー開閉トグルボタン
2. `Project / Thread` 形式のパンくず（現在のワークスペースまたはプロジェクト名と現在のスレッド名）
3. `Ctrl+K` コマンドパレット呼び出しボタン
4. サブエージェント開閉ボタン
5. 右ペイン開閉トグルボタン

現在のスレッド名のみを薄いピルで表し、状態ラベルの表示と長文の末尾省略（`truncate`）に対応する。新規下書き中はスレッド名の位置に `New Chat` を表示する。

サブエージェント開閉ボタンは、選択中の親チャットにサブエージェントが 1 件以上あるときだけ表示する。押すと右ペインを `Subagent` タブで開閉する。実行中のサブエージェントがあるときは、その件数をボタン右上の無彩色バッジ（`--secondary` 面に `--foreground` 文字、100 件以上は `99+`）で示す。

タイトルバーにはチャットやファイルのタブ列を置かない。会話の切り替えは左の受信箱で行う。

### 2.2 ウィンドウ操作領域とドラッグ制御

OS 標準のウィンドウ操作ボタン領域とタイトルバーのドラッグ領域は [AppWorkspaceShell.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/app-shell/AppWorkspaceShell.tsx#L211-L270) の既存構造を保持する。ヘッダ内の操作要素（開閉トグル、パンくず、検索ボタン）はすべてドラッグ対象から除外し、ポインタ操作がウィンドウ移動と競合しないようにする。

### 2.3 非表示とする外殻要素と `Ctrl+K` への統合

- **固定アイコンレールの廃止**: 左端の `AppRail` は、[app-rail-layout.ts](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/app-rail/app-rail-layout.ts#L12-L14) の `selectAppRailVisible` により、設定の `experimentalAppRail` が有効なときだけ表示される。この設定を有効にせず、レイルを表示しない。
- **ヘッダミックスドタブバーの廃止**: チャット画面では [TerminalTitlebarTabs.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/terminal/workbench/TerminalTitlebarTabs.tsx#L66-L118) によるタイトルバーへのタブ列ポータルおよび分割グループのタブ列表示を抑止し、中央領域には選択中の親チャット（または新規ドラフト）1 件だけを表示する。
- **二次画面 9 種の統合**: サイドバー上段の常設ナビゲーション行を廃し、二次画面 9 種（Tasks・Automations・Artifacts・Skills・Plugins・Mobile・Space・Activity・Settings）は `Ctrl+K`（`worktree.palette`）のコマンドパレットから開く。既存のワークスペース機能（ファイル編集、ブラウザー、端末分割）もコマンドパレット経由の導線を維持する。

---

## §3 左サイドバー（受信箱・プロジェクト別表示・完了バー・セッション履歴・使用量メーター）

### 3.1 上段操作の 3 要素

左サイドバー最上部の操作領域は次の 3 要素のみに絞る。

1. `新しいチャット` ボタン（`Mod+N`）
2. 横断検索入力欄
3. `チャット / 履歴` 切替コントロール

`チャット` 側には、§3.6 の切り替えボタンで選んだ「受信箱」か「プロジェクト別」の一方を表示する。

### 3.2 受信箱の優先度順と整列規則

受信箱は統合タブの構造化親チャットを基盤とし、ホスト状態フィードおよび Activity 状態を重ねて表示する。同一ワークスペース識別子を持つ別ホスト間で状態が混在しないよう、ホスト識別子・ワークスペース識別子・セッション識別子の組で一意に管理する。既存の TUI・ボット・子セッション行は受信箱の親行と混同せず、Activity 画面側で扱う。

各行の並び順は次の 4 段階の優先度とする。

| 優先順位 | 区分           | 判定条件                                                                   | 視覚表現                                                                 |
| -------- | -------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 1        | 承認・回答待ち | `awaitsApproval` または `awaitsAnswer` 等の要対応状態                      | 文字ラベルで明示（画面全体で有彩色の状態色を使うのはこの待ちラベルのみ） |
| 2        | 未読の完了     | 未読の完了マークを保持（中央で現在開いているスレッドの完了は未読にしない） | `7px` の点グリフ                                                         |
| 3        | 実行中         | 起動中・停止処理中・ホスト `working`・実行中の子セッションを含む           | 段階回転スピナー（`steps(18)`、`prefers-reduced-motion` 時は静的表示）   |
| 4        | 待機中         | 上記以外の未完了スレッド                                                   | 補助状態なし（無彩色テキスト）                                           |

同一優先順位内の整列は最新活動日時の降順とし、同値の場合はスレッド識別子の辞書順で安定整列する。

### 3.3 折りたたみ可能な「完了」セクションバー（`CompletedSectionBar`）

- **配置と外観**: 受信箱のアクティブ行の下端に全幅・高さ `28px` のセクションバーを配置する。上端に `1px solid var(--app-surface-divider)` を置き、背景はサイドバー面よりわずかに抑えた段差とし、ホバー時は `#222222` へ変化する。
- **内部構成**: 左から開閉矢印（折りたたみ時は `▸`、展開時は `▾`）、ラベル `完了`、右端に等幅数字（`tabular-nums`）の件数バッジを配置する。
- **初期状態と 0 件時の扱い**: 初期状態は折りたたみ（`aria-expanded="false"`）とし、開閉状態を UI 設定へ保存する。完了件数が `0` 件のときも薄い表示でバーを残し、完了領域の存在と位置が常に視認できるようにする。クリックおよびフォーカス時の `Enter` / `Space` で開閉する。
- **完了にする操作**: 受信箱の非実行中行にはホバーおよびフォーカス時に「完了にする」操作を表示する。実行すると、現在の単調増加活動番号（旧ホストでは観測時刻）を UI 設定へ記録して「完了」セクションへ移す。現在中央で開いているスレッドを完了にした場合は、次の未完了スレッド（存在しない場合は空ドラフト）へ自動で切り替わり、Undo 操作を提供する。
- **完了セクション内の行と自動復帰**: 完了セクション内の行は落ち着いた文字色で表示し、クリックで通常どおり閲覧できる。ホバーおよびフォーカス時には「受信箱に戻す」操作を表示する。新しいユーザー送信、承認・回答待ちの発生、実行開始、または記録値より新しい活動番号の観測があった場合は、完了印を自動で外して受信箱へ戻す。
- **検索時の連動**: サイドバー検索入力時はアクティブ受信箱と「完了」セクションを同時に絞り込む。「完了」側に 1 件以上の一致がある間は一時的に自動展開し（一致件数をバッジへ表示）、検索語を消去すると保存済みの折りたたみ状態へ復帰する。

### 3.4 セッション履歴（`AiVaultPanel`）

[AiVaultPanel.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/right-sidebar/ai-vault/panel/AiVaultPanel.tsx#L265-L390) の履歴一覧は次の 2 段ヘッダと 1 行仮想化リストへ圧縮する。

- **ヘッダ 1 段目**: 検索入力欄（`flex-1`、高さ `28px`）、絞り込みボタン、更新ボタンを 1 行に並べる。範囲・ホスト・表示オプションは絞り込みボタンのポップオーバーへ集約し、既定値から変更されている場合のみ件数バッジを表示する。
- **ヘッダ 2 段目**: 高さ `20px` の行に件数（`text-muted-foreground`）とアイコンのみの並び順切替ボタンを配置する。スキャン進捗・エラー・警告は発生時のみ差し込む。
- **一覧行（閉じた状態）**: 高さ `32px`（`px-3`、`gap-2`、ホバー時は `#222222`）の仮想化行として描画する。

```text
[AgentIcon 14px] タイトル（Markdown 記法除去済み・1 行省略）     相対時刻
```

- **状態点と末尾操作**: ライブ状態点は `done` 以外のときのみアイコン右下に重ねる。末尾の操作ボタン群はホバーおよびキーボードフォーカス時のみ相対時刻の位置へ重ねて表示する。タイトルのドラッグ再開と右クリックメニューは維持する。
- **展開詳細**: 行クリックで詳細を展開し、最大 2 行のタイトル、Markdown 記法（強調・インラインコード・見出し/引用/箇条書き記号・リンク/画像記法・余分な空白改行）を除去した最大 3 行の要約（検索結果では検索根拠）、メッセージ数・モデル名・サブエージェント数等のメタ情報、「開く」ボタンおよび「その他」メニューを表示する。

### 3.5 下端の使用量メーター

サイドバー下端の [SidebarToolbar.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/chrome/SidebarToolbar.tsx#L64-L65) 上部に使用量メーターを配置する。同じ使用量を 2 か所に表示しないよう、ステータスバーの使用量エリア（`StatusBarUsageArea`）は空の伸縮領域に置き換え、ゲージと一覧を表示しない。

- **チップ表示**: 高さ `30px`・角丸のボタン 1 つに、各アカウントを `14px` のプロバイダマークと使用率 `%`（0〜100% の四捨五入整数）の組で横に並べる。枠線と背景は置かず、ホバー中とポップオーバー表示中だけ面色を付ける。文字は補助文字色とし、警告・危険の閾値に達した `%` だけを状態色にする。横幅に収まらないアカウントは丸ごと隠し、末尾に `…` を表示する。
- **欠損期間の自動フォールバック**: 右クリックメニューの見出し「サイドバーに表示する期間」で選択された期間（`Session` または `Week`）のデータが該当アカウントに存在しない場合は、マークだけで空欄にせず存在するもう片方の期間（`Week` または `Session`）を自動で代替表示する。表示中の期間種別はツールチップおよび設定表示に明記する。
- **閾値とアカウント状態**:
  - 使用率 `80%` 以上 `95%` 未満で警告色（warning）、`95%` 以上で危険色（danger）、`80%` 未満は通常色（accent / 補助文字色）を用いる。
  - 同一プロバイダに複数アカウントがあり現在使用中でないアカウントは不透明度 `0.5` とする。
  - エラー発生時または表示可能な期間データが存在しない場合は警告アイコンを危険色で表示する。
- **右クリックメニューとツールチップ**: 右クリックメニューには見出し「サイドバーに表示する期間」の下に `Session` / `Week` の選択項目（選択値は永続化）、「使用状況を表示」、「プロバイダーの設定」を置く。ツールチップはポップオーバーが閉じている間だけ表示し、操作の案内を 1 行で示す。各アカウントの「プロバイダ · アカウント名: 期間 %」はボタンの補足説明（`aria-description`）として行ごとに持たせる。
- **並べ替え**: ドラッグ操作およびグリップ要素上での `Alt+↑` / `Alt+↓` によりアカウント順序を並べ替え、設定に永続化する。
- **上向きポップオーバー**: クリックでチップ列の上側に同幅・最大 4 行分の高さ（超過分は縦スクロール）で開く。見出し「使用状況」の下に各アカウント行を配置し、最下部に区切り線と「プロバイダーの設定」行を置く。
  - アカウント行は、左から並べ替えグリップ、`16px` マーク、内容の列を並べ、ホバー時だけ面色を付ける。行の高さは上下余白 `8px`、表示名の行 `20px`、期間ごとに間隔 `6px` と期間の行 `24px` の合計とする。
  - 内容の列の 1 行目には、表示名（未設定時はプロバイダ名＋プラン）と、同一プロバイダ複数アカウント時の「使用中」バッジを置く。
  - 各期間（`Session` / `Week`）の行は、上段に期間名・`{at}にリセット`・使用率 `%` を 1 行で並べ、下段に幅いっぱいの `3px` プログレスバーを置く。
  - `{at}` は、リセットまで 22 時間未満なら時刻、7 日未満なら曜日、それ以上なら月日とする。1 分未満または経過済みのときは、時刻の代わりにリセット直前であることを示す文言を表示する。
  - 期間データがないアカウントは、期間の行の位置にエラー文（危険色）または「使用量を取得できません」を表示する。
- **絞り込みと更新間隔**: Antigravity は `group` が `Gemini ` で始まるバケットへ絞り込む。ポップオーバーが開いている間は 30 秒周期で再描画し、ウィンドウ可視状態では 60 秒ごとの確認で前回取得から 300 秒経過していれば再取得を要求する。

### 3.6 プロジェクト別表示と表示の切り替え

`チャット` 側の一覧は「受信箱」（§3.2 と §3.3）と「プロジェクト別」の 2 つの表示を持つ。プロジェクト別表示は Synara の classic 表示（[Sidebar.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/Sidebar.tsx#L8505-L8560)）に合わせ、プロジェクトの行とその下のチャットの行だけを並べる。プロジェクトの行の形は PARADEV の [DashboardSidebarProjectRow.tsx](file:///C:/devs/github.com/paradevai/paradev/apps/desktop/src/renderer/routes/_authenticated/_dashboard/components/DashboardSidebar/components/DashboardSidebarProjectSection/components/DashboardSidebarProjectRow/DashboardSidebarProjectRow.tsx#L50-L129) に合わせる。2 つの表示は同じチャットの行データを使い、並べ方だけが異なる。

- **切り替えボタン**: 一覧の見出し行の右端に、ベルのアイコンボタンを 1 つ置く。押すと受信箱とプロジェクト別を切り替える。受信箱の表示中は押下状態（`aria-pressed="true"`、`#222222` の面）とし、ラベルは表示中の状態に合わせて「プロジェクト別表示に切り替え」と「受信箱に切り替え」を入れ替える（Synara の [Sidebar.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/Sidebar.tsx#L1266-L1300) と同じ構成）。選んだ表示は端末単位の UI 設定に保存し、再起動後も維持する。初期値はプロジェクト別とする。
- **見出し行**: 表示中の名前（`受信箱` または `プロジェクト`）を補助文字色で置く。プロジェクト別表示では、ホバー時だけ「すべて折りたたむ／すべて展開」ボタンを切り替えボタンの左に表示する。
- **プロジェクトの行**: 高さ `28px`、左余白 `8px`、右余白 `4px`、要素間隔 `8px`、角丸 `rounded-md` とし、ホバー時は `#222222` の面にする（PARADEV の [DashboardSidebarProjectRow.tsx](file:///C:/devs/github.com/paradevai/paradev/apps/desktop/src/renderer/routes/_authenticated/_dashboard/components/DashboardSidebar/components/DashboardSidebarProjectSection/components/DashboardSidebarProjectRow/DashboardSidebarProjectRow.tsx#L68-L72)）。左から `16px` の枠、プロジェクト名（`13px`・medium、1 行で末尾省略）、右端の `24px` の枠を並べる。
- **左の `16px` の枠**: ふだんはプロジェクトアイコン（§3.7）を表示する。行へのホバー中とキーボードフォーカス中は、アイコンの代わりに開閉の矢印を表示する。矢印は閉じているとき右向き、開いているとき下向きとする（PARADEV の [DashboardSidebarProjectRow.tsx](file:///C:/devs/github.com/paradevai/paradev/apps/desktop/src/renderer/routes/_authenticated/_dashboard/components/DashboardSidebar/components/DashboardSidebarProjectSection/components/DashboardSidebarProjectRow/DashboardSidebarProjectRow.tsx#L76-L89)）。
- **右端の `24px` の枠**: ホバー中とキーボードフォーカス中は「このプロジェクトで新しいチャット」（`+`）のボタンを表示する（PARADEV の [DashboardSidebarProjectRow.tsx](file:///C:/devs/github.com/paradevai/paradev/apps/desktop/src/renderer/routes/_authenticated/_dashboard/components/DashboardSidebar/components/DashboardSidebarProjectSection/components/DashboardSidebarProjectRow/DashboardSidebarProjectRow.tsx#L103-L128)）。それ以外のときは、折りたたんだプロジェクトの中に承認・回答待ちか実行中のチャットがある場合だけ、§3.2 と同じ視覚表現（待ちラベルまたは段階回転スピナー）を 1 つ表示する。待ちを実行中より優先する（Synara の [Sidebar.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/Sidebar.tsx#L6919-L6945)）。
- **プロジェクトの行の操作**: 行のクリックと、フォーカス中の `Enter` / `Space` で開閉し、開閉状態は保存する。右クリックとキーボードのメニューキー（`Shift+F10`）でプロジェクトメニューを開き、先頭の項目を「プロジェクトを編集…」とする（PARADEV の [DashboardSidebarProjectContextMenu.tsx](file:///C:/devs/github.com/paradevai/paradev/apps/desktop/src/renderer/routes/_authenticated/_dashboard/components/DashboardSidebar/components/DashboardSidebarProjectSection/components/DashboardSidebarProjectContextMenu/DashboardSidebarProjectContextMenu.tsx#L55-L114)）。行には「その他」（`…`）のボタンを置かない。
- **開閉のアニメーション**: 開閉時はチャットの行の領域の高さと不透明度を `150ms`・`ease-out` で変化させる（PARADEV の [DashboardSidebarProjectSection.tsx](file:///C:/devs/github.com/paradevai/paradev/apps/desktop/src/renderer/routes/_authenticated/_dashboard/components/DashboardSidebar/components/DashboardSidebarProjectSection/DashboardSidebarProjectSection.tsx#L164-L185)）。`prefers-reduced-motion` が有効なときは即時に切り替える。
- **チャットの行**: 高さ `28px`、左の字下げ `32px` とし、チャット名を 1 行で末尾省略する（Synara の [sidebarRowStyles.ts](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/sidebarRowStyles.ts#L81-L90)）。右端には §3.2 の状態表現（待ちラベル、未読の点、段階回転スピナー）だけを置き、待機中は何も置かない。相対時刻、ブランチ名、PR、差分の件数、端末の件数は行に表示しない（Synara も時刻を行から外している。[Sidebar.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/Sidebar.tsx#L6099-L6146)）。完了にしたチャット（§3.3）は補助文字色で同じ一覧に表示する。
- **チャットの行の操作**: ホバー時とキーボードフォーカス時だけ、状態表現の位置に「完了にする」（完了済みの行では「受信箱に戻す」）ボタンを重ねて表示する。クリックで中央にそのチャットを開く。
- **件数の上限**: 1 つのプロジェクトに表示するチャットは最新活動の新しい順に 5 件までとし、超える場合は最後の行の下に `さらに表示` を置く。`さらに表示` は 5 件ずつ追加し、追加後は `表示を減らす` も表示する（Synara の [Sidebar.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/Sidebar.tsx#L610) と [Sidebar.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/Sidebar.tsx#L6750-L6800)）。現在中央で開いているチャットは上限を超えていても表示する。
- **プロジェクトの単位と並び順**: プロジェクトはホストとリポジトリの組で 1 つとし、同じリポジトリの複数ワークツリーで動くチャットは同じプロジェクトの行の下にまとめる。Git で管理していないフォルダーワークスペースも 1 つのプロジェクトとして扱う。プロジェクトの並び順は上流のプロジェクト順序（手動並べ替えを含む）に従う。チャットが 1 件もないプロジェクトも行を表示する。
- **検索時の連動**: サイドバー検索の入力中は、一致するチャットを持つプロジェクトだけを展開した状態で表示し、件数の上限を外す。検索語を消すと保存済みの開閉状態へ戻す。

### 3.7 プロジェクトの編集（名前とアイコン）

プロジェクトメニューの「プロジェクトを編集…」から、Synara の [EditProjectDialog.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/EditProjectDialog.tsx#L54-L258) と同じ構成のダイアログを開く。名前とアイコンを同じ画面で変更する。プロジェクトメニューは、プロジェクト別表示（§3.6）のプロジェクトの行と、上流のプロジェクト見出し（[RepoHeaderProjectActionsMenuContent.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/worktree-list/rows/RepoHeaderProjectActionsMenuContent.tsx#L89-L98)）の両方で使う。上流の「Change Project Icon」（設定画面へ移動する項目）はこの項目に置き換え、「Project Settings」は残す。

- **ダイアログの構成**: 幅 `max-w-md` のダイアログに、見出し「プロジェクトを編集」、入力欄 1 つ、`キャンセル` と `保存` のボタンを置く。入力欄の左端は幅 `40px` のアイコンボタンで、現在のアイコンを `16px` で表示し、右側の区切り線で名前の入力部分と分ける（Synara の [EditProjectDialog.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/EditProjectDialog.tsx#L181)）。開いた直後は名前の入力部分にフォーカスし、文字列を全選択する。
- **名前**: 入力部分の初期値は現在の表示名とし、空欄の placeholder にフォルダー名を表示する。空欄のまま保存すると、表示名をフォルダー名に戻す。
- **アイコン選択のポップオーバー**: アイコンボタンを押すと、入力欄の下に幅 `360px` の不透明なポップオーバーを開き、検索欄にフォーカスする（Synara の [EditProjectDialog.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/EditProjectDialog.tsx#L206-L220)）。上から順に `絵文字 / アイコン` のタブ、検索欄、色の行（アイコンのタブのときだけ）、8 列の格子を置く。格子は最大高さ `176px` で縦にスクロールする（Synara の [ProjectAppearancePicker.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/ProjectAppearancePicker.tsx#L140-L323)）。
- **アイコンのタブ**: Synara の 48 種の候補（[projectAppearance.ts](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/lib/projectAppearance.ts#L56-L396)。フォルダー、コード、端末、本、ロケットなど）を同じ順序で、同じ意味の lucide アイコンに対応させて並べる。上流のアイコン候補（[repo-icon.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/repo/repo-icon.tsx#L33)）のうち Synara の候補と重ならないものは末尾に並べ、保存済みのアイコンが表示できなくならないようにする。検索は、検索語の各単語が候補のラベルか検索用キーワードのいずれかの単語の先頭に一致したときに候補を残す（Synara の [ProjectAppearancePicker.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/ProjectAppearancePicker.tsx#L40-L48)）。
- **色の行**: 上流のプロジェクト色（[repo-badge-color.ts](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/repository/appearance/repo-badge-color.ts) の `REPO_COLORS`）8 色を丸で並べる。先頭の無彩色 `#737373` を既定色とする。色を選ぶとアイコンの格子がその色で表示され、アイコンを選んでいる場合はその色も選択値になる。絵文字を選んでいる間に色を選んでも絵文字は置き換えない（Synara の [ProjectAppearancePicker.tsx](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/components/ProjectAppearancePicker.tsx#L131-L136)）。
- **絵文字のタブ**: Synara の同梱候補（[projectEmoji.ts](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/lib/projectEmoji.ts)）を検索用キーワードとともに並べる。検索欄に入力や貼り付けをした絵文字も先頭の候補にする。絵文字を選ぶとポップオーバーを閉じる。
- **キーボード操作**: タブは左右の矢印キーと `Home` / `End` で移動して選択する。格子と色の行はそれぞれ 1 つのタブ位置とし、矢印キーで移動する。アイコンと色は移動と同時に選択し、絵文字は `Enter` か `Space` で選択する。`Esc` はポップオーバーだけを閉じ、もう一度押すとダイアログを閉じる。
- **保存**: `保存` を押すか入力部分で `Enter` を押すと、表示名、アイコン、色をまとめて保存する。保存中はボタンを無効にし、失敗したときはダイアログを開いたまま入力欄の下にエラー文（危険色）を表示する。リモートホストのプロジェクトも同じ操作で保存する。
- **サイドバーでの表示**: アイコンを選んだプロジェクトは、そのアイコンを選んだ色（既定色では補助文字色）で表示する。絵文字は `16px` の枠に収まる大きさで表示する。上流で設定した画像と頭文字のアイコンは、ポップオーバーで別のアイコンを選ぶまでそのまま表示する。

---

## §4 新規ドラフトとモデル・推論レベル選択（単色アイコン配置）

### 4.1 新規ドラフトの起動と入力フォーカス

- `新しいチャット` ボタンおよびチャット画面の `Mod+N` により、入力欄へ即座にフォーカスした空ドラフトを中央へ開く（`Mod+Shift+N` は新規ワークスペース作成として維持する）。
- 同一ワークスペースに未送信の空ドラフトが既に存在する場合は新規作成せずそれを再利用する。
- 対象ワークスペースは現在のワークスペースを引き継ぎ、サイドバー検索によって単一のプロジェクト／ワークスペースに絞られている場合はその対象を採用する。実行先を特定できない場合は中央へ実行先選択欄を表示したまま本文入力を許可し、送信のみ実行先確定後に有効化する。送信前の本文・添付・モデル選択はレンダラー側で保持する。

### 4.2 初期モデル選択の解決順序

選択状態の単位は「ホスト・プロバイダ・モデル・推論レベル」とし、次の優先順で解決する。

1. プロジェクトの明示既定（ホストとプロジェクトをキーとする設定）
2. 開いていたチャットの設定
3. 最後に使用した設定（ホスト・アカウント・プロバイダ・モデル単位）
4. 対象プロバイダの既定

候補のモデルが現在の実行先・アカウントで利用不可の場合は次の候補へ進み、推論レベルのみ不適合の場合は同モデルのままレベル指定を省略する。対象ワークスペースでプロバイダ既定が確定できない場合は `Provider default` と表示し、起動時のモデル指定を省く。遅れて到着したモデルカタログ応答によってユーザーの明示選択を上書きしない。

### 4.3 送信とバックグラウンド投入

- **ドラフト中の `Enter`**: フォアグラウンド起動（`activate: true`）でチャットを開始し、送信文を会話へ表示して入力欄を下端へ移す。
- **ドラフト中の `Mod+Enter`**: バックグラウンド起動（`activate: false`）でセッションを受信箱の実行中へ追加し、中央領域は同一実行先の新しい空ドラフトへ戻す。応答待ちの完了によって新ドラフトからフォーカスを奪わない。
- **実行中チャットでのキー操作**: `Enter` で通常の送信（実行中は送信待ちキューへ追加）、`Mod+Enter` で送信方式切替、`Mod+Shift+Enter` で待機列先頭の `Steer` を実行する。
- **二重送信と誤送信の防止**: IME 変換確定時、キーリピート、および空入力では送信・起動を行わない。送信ごとに一意の `requestId` を発行し、未確定応答の保留中は再送を抑止する。

### 4.4 モデル名横の単色プロバイダ／モデルアイコン（`A\` 等）

- **配置位置**: 入力欄フッターは左に実行先、右にモデル選択トリガ（`[アイコン モデル名 · 推論レベル ▾]`）を 1 行で配置する。モデル選択トリガおよびモデル選択ポップオーバー内の全モデル行（`お気に入り`・検索結果・プロバイダ別一覧すべて）において、**モデル名のすぐ左に `14px` の `currentColor` 単色アイコンを配置する**。
- **意匠と解決順**: 上流のモデル選択 UI（[NativeChatSessionOptionPickers.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPickers.tsx#L84-L152) 等）にはアイコンがなく、既存の [provider-icons.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/status-bar/accounts/provider-icons.tsx#L26-L99) では `ClaudeIcon` が固定色 `#D97757`、`MiniMaxIcon` などがラスター画像となっている。Gemini 系モデル（Antigravity などで選べる）用のアイコンは上流にない。本仕様では無彩色の単色 SVG 群に統一し、使用量メーターのマークと意匠をそろえる。解決はモデルファミリを優先し、判別不能時にハーネス（プロバイダ）へフォールバックする。

| 対象ファミリ / プロバイダ                                                           | 単色 SVG シンボル仕様                               |
| ----------------------------------------------------------------------------------- | --------------------------------------------------- |
| Anthropic / Claude 系                                                               | **`A\`** の文字型シンボル（`currentColor`）         |
| OpenAI / Codex 系                                                                   | 結び目マーク（`currentColor`）                      |
| Gemini 系                                                                           | 4 芒星マーク（`currentColor`）                      |
| xAI / Grok・Cursor・OpenCode・DeepSeek・Kimi・MiniMax・Pi・Antigravity・Muse・ZCode | 各プロバイダ固有の単色 SVG マーク（`currentColor`） |

### 4.5 モデル・推論レベル選択ポップオーバーの挙動

- モデルまたは推論レベルをクリックしてもポップオーバーを閉じず、連続した調整を許容する。`Esc` キーまたは外部クリックで閉じ、直前のトリガ（または入力欄）へフォーカスを返す。
- 検索語を入力すると対象ホストで利用可能な全プロバイダからモデル名・モデル識別子・プロバイダ名を横断一致させて表示する。
- 入力欄にフォーカスがある状態で `Shift+Tab` を押すと、現在モデルの次の推論レベルへ循環切替する。最終使用設定は送信受理時に記録する。

---

## §5 会話タイムラインと末尾の送信待ちキュー

### 5.1 メッセージ表現と折り畳み

- **ユーザー発言**: 右寄せバブル（最大幅 `80%`、面 `#191919`、枠線なし）。
- **アシスタント応答**: カード枠およびアバターを持たない Markdown 本文（会話列の最大幅 `720px`〜`736px`）。コードブロックは枠線なし・コード面背景で表示する。
- **要約折り畳み**: 連続するツール呼び出しは 1 行の要約へ折り畳み、完了ターンは `Worked for ...` の 1 行表示へ折り畳む。
- **サブエージェント浮動チップの抑制**: 実行中サブエージェントの浮動チップは、会話内の対象サブエージェントカードがビューポート外へ出たときだけタイムライン下端に表示し、視界内での重複導線を防ぐ。

### 5.2 会話末尾の送信待ちキュー

- **配置**: 実行中に追加送信した待機メッセージは、入力欄上部の独立枠ではなく会話タイムライン末尾（[NativeChatMessageList.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/NativeChatMessageList.tsx#L370-L420) の待機行直後、同一会話列幅内）にインライン表示する。独自の高さ制限や内側スクロールを設けない。
- **行操作**: 各待機行はホバーおよびキーボードフォーカス時（タッチ環境では常時メニューボタン）に `Steer / 編集 / 取消` を表示する。`Steer` の動作表示はホスト能力とセッション状態に従い、アイドル時は `Send now`、現ターンの中断が必要な場合は `Interrupt and send`、即時送信不可時は待機継続を示す。
- **一時停止と再開**: 停止・エラー・上限到達などにより送信待ちの自動配信が止まった場合は、末尾ブロックに `送信待ちを一時停止中 · 理由` と `再開` ボタンを表示する。
- **重複防止とスクロール位置保持**: 配信されて実送信（`queuedMessageId` 一致）へ移る際は、同一描画更新内で待機行から通常のユーザー行へ置き換え、二重描画しない。履歴を読み返すために末尾から離れている読者に対しては行アンカーを維持し、待機行の増減や編集で末尾へ強制スクロールしない。

---

## §6 親チャットの横に開く統合右ペイン（`Subagent / Diff / Terminal`）

### 6.1 基本構造とレスポンシブ配置

- 初期状態は閉じている。ヘッダに `Subagent / Diff / Terminal` の 1 列タブを備える。
- 十分な幅がある場合は親会話の右隣に分割配置し、ウィンドウ幅 `1080px` 未満（または親会話と右ペイン双方の最小幅を満たさない幅）では会話領域の上へ重ねる非モーダル表示とする。

### 6.2 親チャット維持とサブエージェント表示

- 会話内のサブエージェント行またはステータス一覧から子を開いても、右ペインへ子詳細を表示し、親の会話履歴・スクロール位置・入力中の下書き・親の承認および回答カードを隠さず（`invisible` / `inert` にしない）アンマウントもしない。
- 子詳細から孫を開いた場合は右ペイン内表示を切り替え、Back 操作は spawn chain に従って戻り、Esc キーは右ペイン内にフォーカスがあり上位メニュー等が消費しなかった場合に 1 段戻る。親セッションを閉じるかコンテキストをクリアした際は選択を破棄する。

### 6.3 各タブの機能範囲

| タブ       | 表示内容と制約                                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Subagent` | 選択中サブエージェントの会話履歴・ステータス・停止操作を表示する。子宛て入力欄はホスト能力が接続済みの接続先に限る                                                                   |
| `Diff`     | 現在のワークスペースの未コミット変更一覧と読み取り専用差分プレビューを表示する。Git 非管理フォルダーでは利用不可表示とし、明示的なファイル編集や競合解消は既存のエディター画面で行う |
| `Terminal` | 現在のワークスペースの端末一覧から選択して表示する。既存端末の単一マウント・PTY 出力・フォーカスを維持したまま配置先だけを切り替え、新規端末の作成導線も備える                       |

### 6.4 スレッド単位の状態永続化と開閉操作

開閉状態、ペイン幅、アクティブタブ、および選択中のサブエージェント・差分ファイル・端末は親スレッド（およびドラフト）単位で永続保持する。同じペイン切り替えボタンを押したときはタブ構成と選択状態を維持したまま閉じ、閉じた際は直前のトリガー要素へフォーカスを戻す。

---

## 未確認事項

- 実機フォント描画環境における `A\` 単色グリフおよび使用量メーターチップの `…` 切り詰め幅の視認性。
- プロバイダ別のモデルカタログ初回取得所要時間と、リモート環境でのドラフト添付転送挙動。
- 右ペインの端末配置切替時における xterm の再フィット、フォーカス追従、および出力保持の挙動。
- 旧ホストの再接続中における同一テキスト再送の識別精度。
- 組み込み Dark テーマ選択下でのチャット端末配色連動時における CSS トークン優先度、ならびにアカウント切替・サインアウト時のレート制限 push 通知到達および Antigravity バケットの `Gemini ` グループ名一致。
