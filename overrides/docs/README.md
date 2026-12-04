# Orca 個人用カスタマイズ仕様

## 1. 概要と目的

本ドキュメント群は、個人利用および非配布を前提とした Orca デスクトップ環境のカスタマイズ方針と実装仕様を定義する。

上流リポジトリ（`stablyai/orca`）の既存ファイルは 1 つも変更しない。すべての機能追加・見た目調整・UI 差し替えを `overrides/` 配下に置き、`overrides/` の外に置く個人用ファイルは、上流のビルド設定を包むルートの `electron.vite.config.js` 1 つだけとする。個人用のコミットは新規ファイルだけで構成されるため、上流の新しいコミットを取り込むときに上流の変更と競合しない。上流の `main` の更新に対しては、`overrides/scripts/sync-upstream.mjs` による取り込みと変更検知で追従する。フォークの `main` は PR で変更を受けるため、載せ替え（rebase）ではなくマージで取り込み、PR を開く。

## 2. 設計原則

- **静かでノイズが少なく、認知負荷のかからない見た目**: 見た目と配色は Zeron に合わせ、機能と配置は Synara と PARADEV を参考にする。組み込み Dark テーマを基準として動作させ、インラインスタイルで変数を上書きするプラグインテーマは使用しない。値と部品の規則は [ui-spec.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/ui-spec.md) の §1 に従う。
- **面と重ねる色**: ウィンドウの地を `#0e0e10`、左サイドバーのカードを `#19191a`、会話ペインのカードを `rgba(237, 237, 239, 0.035)` とする。ホバー、押下、塗りのある部品、選択中は、Zeron の役割別の透明な白を面に重ねて表す。
- **境界線の限定**: 枠線は、会話ペインのカードの縁、浮動面の縁、区切り線、入力欄の縁、変更ファイルのカードだけに置く。ホバーと選択は重ねる色で表し、キーボードフォーカスだけを輪郭で表す。
- **色の節制**: 色は、チャットの状態、差分、PR の状態、警告と危険、ユーザーがプロジェクトの編集で選んだアイコンの色だけに使う。
- **繰り返しの排除と単一導線**: 絞り込みやグループの見出しが示している情報は行に繰り返さない。補助的な操作はホバー中とフォーカス中だけ表示する。常設アイコンレール（`AppRail`）とヘッダのファイル／端末ミックスドタブバーを排し、単一導線とキーボード主体の操作を優先する。
- **寸法の統一**: 操作部品の高さは `28px`・`32px`・`40px` の 3 段階だけを使う。`prefers-reduced-motion` 有効時はアニメーションを停止する。

## 3. ドキュメント一覧

- [README.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/README.md): 全体方針と開発フェーズ計画
- [ui-spec.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/ui-spec.md): 画面構造・コンポーネント・操作仕様
- [architecture-and-phases.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/architecture-and-phases.md): `overrides/` 実装設計・型契約・上流ファイル対応・検証項目

## 4. 段階的開発計画と完了条件

### Phase 0: 土台と追従機構

- **リポジトリ構成**: 上流 `stablyai/orca` を基準コミットで浅く clone し、`upstream`（上流）と `origin`（個人用フォーク `hoshimiyacelica/orca`）の 2 つのリモートを設定する。基準コミットは上流 `main` のコミットとする。フォークの `main` は基準コミットに個人用のコミットを積み、上流を取り込むマージコミットで進めるブランチとし、最後に取り込んだ基準コミットの SHA を `overrides/upstream-base.txt` に記録する。
- **Vite モジュール解決プラグイン**: `overrides/build/upstream-overrides-plugin.ts` を、ルートの `electron.vite.config.js` から main、preload、レンダラー、レンダラー内ワーカーのプラグイン先頭へ登録する。electron-vite は `electron.vite.config.js` を `electron.vite.config.ts` より先に読み込むため、上流のビルドスクリプトを変更せずに登録できる。`src/renderer/src`・`src/main`・`src/preload`・`src/shared` と `overrides/` の同名ディレクトリを組にしたルート対応表を持ち、エイリアス（`@/`・`@renderer/`・`@main/`・`@preload/`・`@shared/`）と上流モジュールからの相対インポートに対し `overrides/` 側を優先解決する。相対インポートは解決先が属する上流ルートの組で差し替えるため、`src/main` から `src/shared` への相対インポートも `overrides/shared/` に差し替わる。差し替え先から元モジュールを参照するための `@upstream/`・`@upstream-main/`・`@upstream-preload/`・`@upstream-shared/` エイリアスを提供する。`overrides/` 内での相対インポートはビルドエラーとする。
- **TypeScript パスとエクスポート契約検査**: `overrides/tsconfig.web.json`・`overrides/tsconfig.node.json`・`overrides/tsconfig.preload.json` の `paths` で `overrides/` を優先解決する。`overrides/scripts/check-overrides.mjs` は、上流と同名ファイルごとのエクスポート契約を `overrides/contracts/<領域>/` に生成し、相対インポートの有無と型を検査する。
- **fork ビルドの判定**: `node overrides/scripts/verify-fork-build.mjs` は、`out/renderer` が `electron.vite.config.js` を通ったビルドかを判定する。上流の `:parallel` 系スクリプトは `--config` で上流設定を直接読み込み差し替えを迂回するため、個人用ビルドには `--config` を付けない `pnpm build:electron-vite` を使う。
- **自動追従スクリプト**: `overrides/scripts/sync-upstream.mjs` により、`stablyai/orca` の `main` の最新コミット取得、フォークの `main` への上流のマージ（`git merge --no-ff`）、上流ファイルを変更していないことの検査、差し替え元の上流ファイルが旧基準コミットと新基準コミットの間で変わったかどうかの検知、および取り込み PR の作成を実行する。PR は「Create a merge commit」でマージする。最初は手元の PC で実行し、CI への移行は後で判断する。

**完了条件**（達成済み）:

1. `main` が `overrides/upstream-base.txt` に記録した基準コミットを祖先に持ち、基準コミットから `main` までの差分が `overrides/` と `electron.vite.config.js` だけである。
2. 空の `overrides/renderer/src` 状態でビルドが成功し、出力が上流の設定でのビルドと一致する。
3. 試験的な 1 ファイル差し替えで `@/` 経由と相対インポート経由の双方の呼び出し元が差し替え後モジュールを参照する。
4. `sync-upstream.mjs` による上流 `main` の取り込み PR の作成と、差し替え元の上流ファイルの変更検知が動作する。

### Phase 1: 見た目・静かな外殻・使用量メーター・履歴圧縮

- **Zeron の配色トークン**: `overrides/renderer/src/assets/main.css` と `overrides/renderer/src/assets/charcoal-tokens.css` により、Dark テーマ時の面・文字・境界・状態のトークンを [ui-spec.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/ui-spec.md) §1.2 と §1.3 の値へ上書きする。
- **`components/ui` 20 ファイルの書き直し**: 20 ファイルを ui-spec.md §1 の見た目（3 段階の高さ、重ねる色、浮動面のぼかしと影）で書き直し、共通のクラスを `flat-surface-classes.ts` にまとめる。書き直したファイルは、すべての公開エクスポート、バリアント名、属性、動作を維持する。部品ごとの変更は [architecture-and-phases.md](architecture-and-phases.md) の「対象 20 ファイルの変更内容」に示す。
- **`Ctrl+K` による二次画面 9 種の統合**: `SidebarNav` の常設ナビボタンを非表示にし、`overrides/renderer/src/components/cmd-j/quick-actions.ts` へ Tasks・Automations・Artifacts・Skills・Plugins・Mobile・Space・Activity・Settings の 9 画面遷移を追加する。`AppRail` は上流で実験機能（`experimentalAppRail`、既定は無効）になっているため差し替えない。
- **`SidebarToolbar` 下端の使用量メーター**: `overrides/renderer/src/components/usage-meter/` および `SidebarToolbar` 差し替えにより、`14px` 単色チップと上向き 4 行ポップオーバーを実装する。選択期間がアカウントに存在しない場合は他方期間を自動代替表示する。
- **1 行化した Agent セッション履歴**: `AiVaultPanel` のヘッダを 2 段へ圧縮し、一覧行を Markdown 記法除去済みの `32px` 1 行仮想化表示へ変更し、クリックで詳細を展開する。

**完了条件**:

1. 組み込み Dark テーマで、ウィンドウの地、左サイドバーのカード、会話ペインのカードが ui-spec.md §1.2 の値になり、操作部品の高さが `28px`・`32px`・`40px` のどれかになる。
2. `node overrides/scripts/check-overrides.mjs` が、差し替えた `components/ui` のファイルのエクスポート契約、CSS が使う属性値の存在、型検査のすべてで成功する。
3. サイドバー上段の常設の行が `新しいチャット` と `検索` だけになり、`Ctrl+K` から二次画面 9 種すべてを開ける。
4. 取得データのある全プロバイダが使用量メーターに表示され、80%／95% 閾値・期間自動代替・ドラッグ／キーボード並べ替えが再起動後も維持される。
5. Agent セッション履歴の常設ヘッダが 2 段、閉じた行が `32px` 1 行となり、展開時のみ詳細が表示される。

### Phase 2: 主要ワークフロー

- **44px 1 行パンくずヘッダ**: 左サイドバー開閉、`Project / Thread` パンくず（現在のスレッド名のみ薄いピル、下書き時は `New Chat`）、`Ctrl+K` ボタン、実行中件数バッジ付きのサブエージェント開閉、右ペイン開閉の 1 行構成へ統合する。
- **アクティビティ表示**: 「承認待ち → 入力待ち → 失敗 → 未読の完了 → 実行中」の `優先` の区分、表示を選べる期間の区分（`今日`・`昨日`・`過去 7 日間`・`過去 30 日間`）、`それ以前`、初期状態で閉じた `完了` の区分（新規活動で自動復帰）を実装する。
- **整理した表示との切り替え**: アクティビティ表示と同じ 2 行のチャットの行を、表示オプションの「整理」（プロジェクト、ワークツリーで分けたプロジェクト、ステータス、PR の状態、なし）でまとめて表示する。絞り込みの行の受信箱のアイコンボタンで 2 つの表示を切り替え、範囲のドロップダウンでプロジェクトとホストを絞り込む。
- **サイドバーの幅とコマンドパレット**: サイドバーの幅は上流のリサイズハンドル（`220px`〜`500px`）をそのまま使い、線の色だけを CSS で静かな色に変える。`検索` の行と `Ctrl+K` からコマンドパレットを開く。
- **プロジェクトの編集**: プロジェクトメニューの「プロジェクトを編集…」から、Synara と同じ構成のダイアログで名前とアイコン（絵文字、またはアイコンと色）を変更する。
- **即座に書ける新規ドラフトとモデル選択**: `Mod+N` で即入力可能な空ドラフトを開き、`Mod+Enter` でバックグラウンド投入して次の空ドラフトへ戻る。入力欄は Zeron のピルの形にし、モデル、アカウント、権限の選択をピルの中に置く。ピルの下の行は実行先と数値の指標だけに使う。モデルのチップと選択ポップオーバーではモデル名横に単色プロバイダ／モデルアイコン（`A\` 等）を配置する。
- **会話末尾の送信待ちキュー**: 実行中の追加送信を会話末尾にインライン表示し、各行で `Steer / 編集 / 取消` および一時停止・再開を提供する。
- **親チャットの横に開く統合右ペイン**: スレッド単位で開閉・幅・選択状態を保持する `Subagent / Diff / Terminal` 右ペインを実装し、サブエージェント閲覧時も親の会話・下書き・承認カードを隠さず維持する。

**完了条件**:

1. ヘッダが 44px 1 行となり、同一ワークスペース識別子を持つ別ホスト間でアクティビティ表示の状態が混在しない。
2. `Mod+N` から遅延なく入力でき、4 段階の初期モデル解決・モデルアイコン表示・開いたままの推論レベル選択・`Mod+Enter` 連続投入時にフォーカス奪取が起きない。
3. 送信待ちキュー追加時もコンポーザー位置が押し上がらず、配信後の重複描画や既読位置からの強制スクロールが起きない。
4. 右ペインの開閉・タブ切替で親会話の DOM・下書き・スクロール位置・既存端末 PTY が維持される。
5. 受信箱のアイコンボタンでアクティビティ表示と整理した表示を切り替えられ、選んだ表示、表示オプション、区分とグループの開閉状態、サイドバーの幅が再起動後も維持される。チャットの行の 2 行目には、絞り込みやグループの見出しが示している情報が出ない。
6. 「プロジェクトを編集…」で変更した名前とアイコンが、ローカルとリモートホストの両方のプロジェクトでサイドバーに反映され、再起動後も維持される。

### Phase 3 と別トラック

- **Phase 3（プロバイダ別サブエージェント粒度と子宛て `Steer`）**: [acp-dialect.ts](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/acp-dialects/acp-dialect.ts#L168-L182) を含む各プロバイダアダプタで、子セッション本文の取得粒度（`none / summary / streamed`）と子宛て直接送信（`agentSession.subagentSteer`）およびルートの `rootSendNow` 能力をホスト能力宣言に基づいて段階的に接続する。未広告の能力は UI に出さない。
- **別トラック（日本語訳の分離管理）**: 日本語翻訳の改善は上流への PR 提出を主とし、個人用差分のみを扱う場合はビルド時 JSON キーマージ（`overrides/renderer/src/i18n/ja.overrides.json`）で上書きし、上流翻訳ファイルの丸ごと複製を持たない。
- **別トラック（補助プロセスの Rust 化）**: 補助プロセス（`session-scanner` と `parcel-watcher`）の Rust 化は UI カスタマイズと分離し、Phase 0 の追従基盤確立後に独立トラックとして着手する。
