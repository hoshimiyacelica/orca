# Orca 個人カスタマイズ実装設計・移行計画

対象リポジトリ: `C:\devs\github.com\hoshimiyacelica\orca`（基準は [upstream-base.txt](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/upstream-base.txt) に記録した上流 `main` のコミット）

本書は、個人用カスタマイズ層 `overrides/` の構築・リポジトリ構成・上流追従基盤（Phase 0）から、Zeron の配色トークン・部品差し替え・静かな外殻・使用量メーター・セッション履歴 1 行化（Phase 1）、1 行ヘッダ・アクティビティ表示と整理した表示・サイドバーの幅・コマンドパレット・ピルの入力欄と単色アイコン付きモデル選択・会話の見た目・末尾キュー・統合右ペイン（Phase 2）、およびプロバイダ連携拡張・二層 i18n・補助プロセス軽量化トラック（Phase 3 以降）までの実装契約と上流コード対応を定義する。実機で未検証の挙動および実測待ち項目は [§5 未確認事項と実機検証項目](#5-未確認事項と実機検証項目) に分離する。

---

## 1. Phase 0: `overrides/` 差し替え基盤・リポジトリ構成・上流追従

### 1.1 リポジトリ構成と基準コミット

作業ディレクトリは、上流 `stablyai/orca` を浅く clone したリポジトリである。フォークの `main` は、上流 `main` のコミット（基準コミット）に、個人用のコミットと上流を取り込むマージコミットを積んだブランチとして扱う。フォークの `main` には PR で変更を入れるため、履歴を書き換える操作（rebase と force-push）は使わない。上流のリリースタグは `main` から分かれたリリース用のコミットに付くため、基準にしない。

| 項目                | 内容                                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `upstream` リモート | `https://github.com/stablyai/orca.git`。必要なコミットを SHA 指定で取得する。初回の clone だけ `--depth=1` を使い、追従時は `--depth` を付けない              |
| `origin` リモート   | `https://github.com/hoshimiyacelica/orca.git`。個人用フォークで、`main` と PR のブランチを置く。`main` は PR のマージでだけ進める                             |
| `main`              | 基準コミットに、`overrides/` 一式とルートの `electron.vite.config.js` を追加するコミットと、上流の取り込みを積んだ状態。上流の既存ファイルは変更しない        |
| 基準コミットの記録  | `overrides/upstream-base.txt` に、`main` が最後に取り込んだ上流コミットの SHA（40 文字）を 1 行で書く。上流を取り込むマージコミットがこのファイルを書き換える |

上流 `main` の最新コミットは `git ls-remote upstream refs/heads/main` で調べ、次のように SHA を指定して取得する。浅い clone でも、`--depth` を付けない取得は手元に既にある基準コミットで止まるため、`git merge-base` が旧基準コミットを見つけられる。

```powershell
git fetch --no-tags upstream <コミット SHA>
```

同じ構成を作り直すときは、次の手順を使う。

```powershell
git init orca
git -C orca remote add upstream https://github.com/stablyai/orca.git
git -C orca fetch --depth=1 --no-tags upstream <基準コミット SHA>
git -C orca switch -c main FETCH_HEAD
git -C orca remote add origin https://github.com/hoshimiyacelica/orca.git
```

上流への追従では、`git merge --no-ff --no-commit <新基準コミット>` でフォークの `main` に上流を取り込み、同じコミットで `overrides/upstream-base.txt` を新基準コミットの SHA に書き換える。フォークの `main` は PR を受けて進むため、rebase で個人用コミットを載せ替えると `main` を force-push することになる。マージなら履歴を書き換えずに済み、上流の変更を取り込むのは 1 本の PR で済む。この PR は「Create a merge commit」でマージする。squash や rebase でマージすると新基準コミットが `main` の祖先にならず、次の取り込みで上流の同じ変更と競合する。

### 1.2 Vite 8 `overrides/` 解決プラグインと `electron.vite.config.js` による登録

#### 上流ビルド環境の確定事実

| 項目                 | 内容                                                                                                                                          | 出典                                                                                                                                                                                                                                                                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ツールチェーン       | Vite 8.3.6 / electron-vite ^6 / TypeScript ^7.0.2 / Tailwind ^4.3.5                                                                           | [package.json#L403](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L403)、[#L330](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L330)、[#L399](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L399)、[#L394](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L394)  |
| renderer alias       | `@renderer` と `@` の双方が `src/renderer/src` を指す                                                                                         | [electron.vite.config.ts#L259-L269](file:///C:/devs/github.com/hoshimiyacelica/orca/electron.vite.config.ts#L259-L269)                                                                                                                                                                                                      |
| renderer plugins     | `LAYOUT_OWNER_FOLD_PLUGINS` の展開に続けて、`react`、`tailwindcss`、KaTeX の woff2 限定、ロケール JSON の圧縮、pdfjs、cache retention の 6 点 | [electron.vite.config.ts#L270-L278](file:///C:/devs/github.com/hoshimiyacelica/orca/electron.vite.config.ts#L270-L278)                                                                                                                                                                                                      |
| plugin 実行順序      | Vite 8 は alias plugin を `prePlugins` より前に配置し、bundled 環境では rolldown の native `viteAliasPlugin` に差し替わる                     | [node.js#L34061-L34088](file:///C:/devs/github.com/hoshimiyacelica/orca/node_modules/vite/dist/node/chunks/node.js#L34061-L34088)                                                                                                                                                                                           |
| renderer root と dev | 既定 root は `./src/renderer`、dev では `experimental.bundledDev: true` が有効                                                                | [lib-DoUt4oMD.js#L573](file:///C:/devs/github.com/hoshimiyacelica/orca/node_modules/electron-vite/dist/chunks/lib-DoUt4oMD.js#L573)、[renderer-bundled-dev.ts#L4-L20](file:///C:/devs/github.com/hoshimiyacelica/orca/config/build-plugins/renderer-bundled-dev.ts#L4-L20)                                                  |
| 並列ビルド・配布経路 | `config/electron-vite-target.config.cts` が `electronViteConfig` を共有し、release の web は `out/renderer` から射影される                    | [electron-vite-target.config.cts#L1-L15](file:///C:/devs/github.com/hoshimiyacelica/orca/config/electron-vite-target.config.cts#L1-L15)、[project-renderer-web-client.mjs#L15-L19](file:///C:/devs/github.com/hoshimiyacelica/orca/config/scripts/development/web-client/project-renderer-web-client.mjs#L15-L19)           |
| CSS と tsconfig      | `main.tsx` 等は相対パスで `assets/main.css` を読み込み、renderer の型検査は `config/tsconfig.tc.web.json` が担当する                          | [main.tsx#L4](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/main.tsx#L4)、[tsconfig.web.json#L17-L20](file:///C:/devs/github.com/hoshimiyacelica/orca/config/tsconfig.web.json#L17-L20)、[tsconfig.tc.web.json#L1-L2](file:///C:/devs/github.com/hoshimiyacelica/orca/config/tsconfig.tc.web.json#L1-L2) |

#### モジュール解決規則と禁止事項

プラグインは、上流ルートと overrides ルートの組（ルート対応表）を受け取る。ビルド対象ごとの対応表は次のとおりである。

| ビルド対象                        | ルート対応表（上流 → overrides）                                                 | 差し替え優先のエイリアス    | 上流固定のエイリアス                    |
| --------------------------------- | -------------------------------------------------------------------------------- | --------------------------- | --------------------------------------- |
| renderer と renderer ワーカー     | `src/renderer/src` → `overrides/renderer/src`、`src/shared` → `overrides/shared` | `@`・`@renderer`、`@shared` | `@upstream`、`@upstream-shared`         |
| main                              | `src/main` → `overrides/main`、`src/shared` → `overrides/shared`                 | `@main`、`@shared`          | `@upstream-main`、`@upstream-shared`    |
| preload（`out/preload/index.js`） | `src/preload` → `overrides/preload`、`src/shared` → `overrides/shared`           | `@preload`、`@shared`       | `@upstream-preload`、`@upstream-shared` |

Vite 8 の組み込み alias が `enforce: 'pre'` プラグインより先に動く実測事実に合わせ、プラグインが `config` フックで `resolve.alias` から差し替え優先のエイリアスを取り除き、`resolveId` で全経路を一元解決する。

| import 形式              | 記述場所                         | 解決先                                                                                                                                                                                                |
| ------------------------ | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 差し替え優先のエイリアス | 任意                             | 対応する overrides ルートの `x` を優先し、無ければ上流ルートの `x`                                                                                                                                    |
| `./x` / `../x`           | 対応表のいずれかの上流ルート配下 | 通常解決先がどの上流ルートに属するかで組を選び、その組の overrides ルートに同相対パス・同拡張子のファイルがあれば差し替え、無ければ `null` を返して Vite 既定解決（`?worker`・`?url` 含む）へ委譲する |
| 上流固定のエイリアス     | `overrides/` 配下                | 常に上流ルートの `x`（元ファイルの再輸出・ラッパー用、再差し替えしない）                                                                                                                              |
| `./x` / `../x`           | `overrides/` 配下                | **ビルドエラー**（TypeScript `paths` は相対 import に代替先を持てず解決先が乖離するため禁止）                                                                                                         |

たとえば `src/main` のファイルが `../shared/file-watch/watcher-ignore-dirs` を相対 import すると、解決先は `src/shared` に属するため、`overrides/shared/file-watch/watcher-ignore-dirs.ts` があればそれに差し替わる。Rollup の入口ファイル（`main-build-entry-points.ts` の全入口と preload の `index.ts`）は importer なしで解決されるため差し替えられない。入口が import する下位モジュールを差し替える。

`overrides/shared` の差し替えは main・preload・renderer のビルドに反映されるが、CLI（`tsc` で `src/shared` を直接コンパイル）、guest preload 6 本（`configFile: false` の独立ビルド）、Vitest には反映されない。

#### プラグインの実装

解決規則は [upstream-overrides-plugin.ts](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/build/upstream-overrides-plugin.ts) の `createUpstreamOverridesPlugin` が実装する。`@/x` が `overrides/` にも上流にも見つからないときは `null` を返し、Vite の既定の解決に任せる。

#### 上流ファイルを変更しない登録

ルートの [electron.vite.config.js](file:///C:/devs/github.com/hoshimiyacelica/orca/electron.vite.config.js) は、上流の `electron.vite.config.ts` の既定エクスポートを読み込み、[electron-vite-overrides-config.ts](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/build/electron-vite-overrides-config.ts) の `withUpstreamOverrides` で包んで返す。`withUpstreamOverrides` は、上流の設定の main `plugins`、preload `plugins`、renderer `plugins` と `worker.plugins` の先頭に解決プラグインを追加する。main では上流の Sucrase プラグインより前に置かれるが、解決プラグインは `resolveId` だけを持つため `transform` の順序は変わらない。renderer のワーカーにも追加するのは、プラグインが `resolve.alias` から `@` と `@renderer` を取り除くため、ワーカー側のビルドでも `@/` を解決する必要があるからである。差し替えファイルが 1 つも無いとき、`out/main`・`out/preload`・`out/renderer` は解決プラグインを追加する前のビルドとバイト単位で一致する。

electron-vite は設定ファイルを `electron.vite.config.js`、`.ts`、`.mjs`、`.cjs`、`.mts`、`.cts` の順に探し、最初に見つかったファイルを使う（[lib-DoUt4oMD.js#L1510-L1518](file:///C:/devs/github.com/hoshimiyacelica/orca/node_modules/electron-vite/dist/chunks/lib-DoUt4oMD.js#L1510-L1518)）。このため、上流の `build:win`・`build:electron-vite`・`dev` は、上流のスクリプトを変更しなくても `electron.vite.config.js` を使う。

- 上流の `.gitignore` は `/electron.vite.config.js` を無視対象にしている。このファイルは追跡済みなので無視の影響を受けないが、新しく追加し直すときは `git add -f` が必要である。
- 並列ビルド用の [electron-vite-target.config.cts#L1-L15](file:///C:/devs/github.com/hoshimiyacelica/orca/config/electron-vite-target.config.cts#L1-L15) は `--config` で指定され、上流の `electronViteConfig` を直接読み込むため、差し替えが適用されない。`build:electron-vite:parallel`・`build:release:javascript:parallel`・`build:release:parallel`・`build:release-overlap:app` はこの経路を使うので、個人用ビルドでは使わず、`--config` を付けない `pnpm build:electron-vite` を使う。
- ビルド後に `node overrides/scripts/verify-fork-build.mjs` を実行すると、`out/renderer/.vite/manifest.json` が `overrides/renderer/src` のモジュールを含むかどうかで、`out/` が `electron.vite.config.js` を通ったビルドかを判定する。含まなければ終了コード `1` を返す。この判定は renderer の出力だけを見るため、main と preload を別経路で作り直した場合は検出できない。

### 1.3 TypeScript 検査・エクスポート契約・上流差分検知・自動追従スクリプト

#### `overrides/tsconfig.web.json` の構成

`config/tsconfig.tc.web.json` を `extends` し、`composite: false`・`noEmit: true` のもとで `paths` と `include` を定義する。

| 設定キー                                      | 値・優先順                                                                                                                                                                                                                | 役割                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `extends`                                     | `../config/tsconfig.tc.web.json`                                                                                                                                                                                          | 上流の厳格型チェック・DOM/ES 設定を継承                               |
| `compilerOptions.paths`（`@` / `@renderer`）  | `["./renderer/src/*", "../src/renderer/src/*"]`                                                                                                                                                                           | `overrides` 側を先頭に置き、Vite 解決順序と一致させる                 |
| `compilerOptions.paths`（`@upstream`）        | `["../src/renderer/src/*"]`                                                                                                                                                                                               | 元モジュールの型参照専用                                              |
| `compilerOptions.paths`（`@shared`）          | `["./shared/*", "../src/shared/*"]`                                                                                                                                                                                       | `overrides` 側を先頭に置き、Vite 解決順序と一致させる                 |
| `compilerOptions.paths`（`@upstream-shared`） | `["../src/shared/*"]`                                                                                                                                                                                                     | 元の共有モジュールの型参照専用                                        |
| `include`                                     | `../src/renderer/src/env.d.ts`, `../src/renderer/src/**/*`, `../src/preload/api-types.ts`, `../src/preload/api/**/*`, `../src/shared/**/*`, `./renderer/src/**/*`, `./contracts/renderer/**/*`, `./contracts/shared/**/*` | 上流呼び出し元・override 本体・契約生成物を単一プロジェクトとして検査 |

`config/tsconfig.node.json` を `extends` する 2 つのプロジェクトが、renderer 以外を検査する。どちらも `include` に `../src/main/**/*` のような上流ディレクトリ全体を入れず、上流の型は import をたどって読み込む。

| プロジェクト                      | `include`                                                                                             | `paths`                                                                              |
| --------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `overrides/tsconfig.node.json`    | `./build/**/*.ts`, `./main/**/*`, `./shared/**/*`, `./contracts/main/**/*`, `./contracts/shared/**/*` | `@main`・`@shared`（overrides 側が先頭）、`@upstream-main`・`@upstream-shared`       |
| `overrides/tsconfig.preload.json` | `./preload/**/*`, `./contracts/preload/**/*`                                                          | `@preload`・`@shared`（overrides 側が先頭）、`@upstream-preload`・`@upstream-shared` |

`overrides/tsconfig.json` は、上の 3 つのプロジェクトを `references` で並べるだけの設定で、`files` は空である。

#### エクスポート契約検査（`overrides/scripts/check-overrides.mjs`）

上流ファイルが相対パスで対象モジュールを import している場合、TypeScript 単体では上流の型だけを見てしまう。そのため、[generate-override-contracts.mjs](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/scripts/generate-override-contracts.mjs) が、renderer・main・preload・shared の各領域で、上流に同名ファイルが存在する `.ts` / `.tsx` override ごとに `overrides/contracts/<領域>/` 配下へ契約ファイルを生成する。契約ファイルは、override の値のエクスポートが上流の値のエクスポートをすべて含み、型が互換であることを表す。上流の文字列・数値・真偽値の定数はリテラル型なので、値の違いで失敗しないように上流側を `string`・`number`・`boolean` へ広げて比較する。型だけのエクスポート（`type`・`interface`）は契約に含まれない。

[check-overrides.mjs](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/scripts/check-overrides.mjs) は、契約の生成、全領域の overrides ルート内の相対 import の検出、`overrides/renderer/src` の CSS 属性検査、`overrides/tsconfig.node.json`・`overrides/tsconfig.web.json`・`overrides/tsconfig.preload.json` の型検査を順に実行し、1 つでも失敗すれば終了コード `1` を返す。`overrides/preload` にファイルが無いときは、入力が無いと `tsc` が TS18003 で失敗するため、`overrides/tsconfig.preload.json` の型検査を省略する。`overrides/contracts/` は生成物なので `overrides/.gitignore` で追跡対象から外す。

```powershell
node overrides/scripts/check-overrides.mjs
```

#### 上流への自動追従（`overrides/scripts/sync-upstream.mjs`）

[sync-upstream.mjs](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/scripts/sync-upstream.mjs) は、最初は手元の PC で実行する。CI への移行は後で判断する。フォークの `main` は PR で変更を受けるため、`main` を直接書き換えず、上流を取り込んだブランチを push して PR を開く。

```powershell
node overrides/scripts/sync-upstream.mjs [--commit <SHA>] [--remote upstream] [--base main] [--skip-install] [--no-pr] [--build]
```

`<current>` は `<base>` の `overrides/upstream-base.txt` の SHA、`<latest>` は新しい基準コミットの SHA、`<fork-head>` は取得した `origin/<base>` の SHA を表す。`<base>` は `--base` で指定するフォークのブランチで、既定は `main` である。ブランチ名とコミットメッセージには SHA の先頭 10 文字（`<short>`）を使う。

| 順  | 処理内容                         | コマンド・判定条件                                                                                                                                                                                                                                |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 作業ツリーの確認                 | `git status --porcelain` が空でなければ中止。現在のブランチ名は問わない                                                                                                                                                                           |
| 2   | 上流 `main` の最新コミット取得   | `--commit` がなければ `git ls-remote upstream refs/heads/main` の SHA を使う。40 文字の SHA でなければ中止                                                                                                                                        |
| 3   | フォークの `<base>` と基準比較   | `git fetch --no-tags origin <base>` で `<fork-head>` を得て、`git show <fork-head>:overrides/upstream-base.txt` を `<current>` とする。`<latest>` と一致すれば `up to date` を表示して終了コード `0`                                              |
| 4   | 新基準コミットの取得             | `git fetch --no-tags upstream <latest>`（`--depth` なし）。浅い clone でも取得が既知の基準コミットで止まるため、`git merge-base` が `<current>` を見つける                                                                                        |
| 5   | 差し替え元の変更検知             | `<fork-head>` の `overrides/renderer/src` の各ファイルに対応する `src/renderer/src` のファイルを `git diff --name-status --no-renames <current> <latest>` で調べる。変更があっても止まらず、PR 本文の確認項目に入れる                             |
| 6   | 取り込み                         | `sync/<short>` ブランチを `<fork-head>` から作り、`git merge --no-ff --no-commit <latest>` を実行する。ブランチが手元か `origin` に既にあれば中止。競合したら `git merge --abort` して元のブランチへ戻り、`sync/<short>` を削除して終了コード `1` |
| 7   | 上流ファイルを変更していない確認 | `git diff --name-only <latest>` の全ファイルが `overrides/` 配下か `electron.vite.config.js` でなければ、手順 6 と同じ後始末をして終了コード `1`                                                                                                  |
| 8   | 基準コミット更新                 | `overrides/upstream-base.txt` を `<latest>` に書き換え、取り込みと同じ 1 つのコミット `chore(overrides): merge upstream main <short>` を作る                                                                                                      |
| 9   | 依存パッケージ同期と検査         | `--skip-install` がなければ `pnpm install --frozen-lockfile`。続けて `check-overrides.mjs` と同じ契約・相対 import・型検査を実行する。失敗したら `sync/<short>` を残して終了コード `1`。push と PR は作らない                                     |
| 10  | PR の作成                        | `--no-pr` なら `sync/<short>` を残して終了する。なければ `git push -u origin sync/<short>` のあと `gh pr create --repo <owner/repo> --base <base>` で PR を開く。`<owner/repo>` は `origin` の URL から求める                                     |
| 11  | Windows ビルド（任意）           | `--build` 指定時に `pnpm run build:win`（[package.json#L189](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L189)）を実行                                                                                                           |

PR 本文には、旧基準コミットと新基準コミットの SHA、上流の比較 URL（`https://github.com/stablyai/orca/compare/<current>...<latest>`）、手順 5 の変更一覧を確認項目（`- [ ]`）にしたもの、および「Create a merge commit」でマージする指示を書く。変更検知は旧基準コミットと新基準コミットの差分で判定するため、差し替え時点の blob を記録するファイルは持たない。

手順 9 で失敗したときは、`sync/<short>` ブランチで override を直してコミットし、push して PR を手で開く。PR は必ず「Create a merge commit」でマージする。squash や rebase でマージすると上流の履歴と `main` がつながらなくなり、次の取り込みで競合する。

#### `overrides/` ディレクトリ全体構成

次の構成は Phase 2 までを終えたときの配置である。現在ないファイルには `# 新規` を付ける。左サイドバーの `sidebar-chats/` と `fading-text/` は、左サイドバーの設計（§3.2、§3.6）を実装した後の配置である。

```text
overrides/
  build/
    electron-vite-overrides-config.ts
    upstream-overrides-plugin.ts
  contracts/
  docs/
    README.md
    ui-spec.md
    architecture-and-phases.md
  main/
    window/
      main-window/
        main-window-visual-lifecycle.ts
  renderer/
    src/
      app-shell/
        AppWorkspaceShell.tsx
        chrome/
          workspace-chrome-metrics.ts
        shell-center-mode.ts
        shell-header/
          ShellBreadcrumb.tsx
          ShellHeader.tsx
          shell-header-model.ts
          use-shell-crumb.ts
          use-text-clipped.ts
      assets/
        charcoal-tokens.css
        main.css
        shell-frame.css
      components/
        app-rail/
          app-rail-layout.ts
        cmd-j/
          quick-actions.ts
          session-history-quick-action.ts
        editor/
          diff/
            monaco-view/
              diff-editor-word-wrap-options.ts
        agent/
          AgentLaunchSetupPanel.tsx
          AgentPickerModelRow.tsx
        icons/
          ModelProviderIcon.tsx  # 新規
          model-picker-agent-context.ts  # 新規
          model-vendor-glyph.ts  # 新規
        native-chat/  # 配下はすべて新規
          NativeChatMessageList.tsx
          NativeChatStructuredSession.tsx
          appearance/
            native-chat-appearance-style.ts
          composer/
            controls/
              NativeChatComposerAccountChip.tsx
              NativeChatComposerActions.tsx
              NativeChatComposerDetails.tsx
              native-chat-composer-placeholder.ts
            editor/
              NativeChatComposerField.tsx
              use-native-chat-composer-keydown.ts
          conversation/
            turns/
              NativeChatWorkingStatus.tsx
          messages/
            rows/
              NativeChatUserBubble.tsx
          queue/
            NativeChatQueuedMessageList.tsx
          session/
            options/
              controls/
                NativeChatEffortControl.tsx
                NativeChatSessionOptionPickerTrigger.tsx
                NativeChatSessionOptionPickers.tsx
                native-chat-effort-cycle.ts  # 新規
                native-chat-session-option-pending-pick.ts  # 新規
                use-native-chat-effort-shift-tab.ts  # 新規
                use-native-chat-session-option-picks.ts  # 新規
          subagents/
            NativeChatSubagentSheet.tsx
            NativeChatSubagentSheetLayer.tsx
            NativeChatSubagentTranscripts.tsx
            native-chat-open-subagent.ts
          tools/
            diffs/
              NativeChatTurnDiffRollup.tsx
            runs/
              NativeChatToolRun.tsx
              native-chat-tool-run-label.ts
            tasks/
              NativeChatStructuredSessionStatus.tsx
        project-edit/
          EditProjectDialog.tsx
          ProjectAppearancePicker.tsx
          project-edit-draft.ts
          project-edit-request.ts
          project-emoji-options.ts
          radio-grid-keyboard.ts
        project-menu/
          project-menu-items.tsx
        repo/
          repo-icon.tsx
        right-sidebar/  # 配下はすべて新規
          RightSidebar.tsx
          RightSidebarCloseButton.tsx
          activity-bar/
            RightSidebarSideActivityBar.tsx
            right-sidebar-top-activity-bar.tsx
          ai-vault/
            panel/
              AiVaultPanelHeader.tsx
            session-list/
              AiVaultSessionListBar.tsx
              AiVaultSessionRow.tsx
              ai-vault-virtual-rows.ts
              plain-session-text.ts
          source-control/
            listing/
              open-uncommitted-entry.ts
        sidebar/
          SidebarBotsSplit.tsx
          SidebarModalHost.tsx
          chrome/
            SidebarHeader.tsx
            SidebarNav.tsx
            SidebarToolbar.tsx
          setup-script-prompts/
            SetupScriptPromptCard.tsx
          workspace-card/
            template/
              WorktreeCardsIntroNotice.tsx
          worktree-list/
            listing/
              WorktreeList.tsx
            rows/
              RepoHeaderProjectActionsMenuContent.tsx
        fading-text/
          FadingText.tsx
          use-text-clipped.ts
        sidebar-chats/
          ProjectGlyph.tsx
          SidebarChatHoverCard.tsx
          SidebarChatList.tsx
          SidebarChatRow.tsx
          SidebarChatStatusGlyph.tsx
          SidebarGroupHeader.tsx
          SidebarHiddenWorkspacesNotice.tsx
          SidebarListNodes.tsx
          SidebarListPager.tsx
          SidebarListSection.tsx
          SidebarProjectMenu.tsx
          SidebarPullRequestMeta.tsx
          SidebarScopeDropdown.tsx
          SidebarViewOptionsMenu.tsx
          open-project-new-chat.ts
          open-sidebar-chat.ts
          sidebar-bots-mode.ts
          sidebar-chat-completion.ts
          sidebar-chat-groups.ts
          sidebar-chat-hover.ts
          sidebar-chat-icons.tsx
          sidebar-chat-marks.ts
          sidebar-chat-projections.ts
          sidebar-chat-row-lines.ts
          sidebar-chat-row-parts.tsx
          sidebar-chat-row-sources.ts
          sidebar-chat-rows-context.tsx
          sidebar-chat-rows.ts
          sidebar-chat-time.ts
          sidebar-chat-visibility.ts
          sidebar-chats-view-state.ts
          sidebar-group-actions.ts
          sidebar-group-presentation.ts
          sidebar-hide-filters.ts
          sidebar-list-plan.ts
          sidebar-pull-request-states.ts
          sidebar-view-option-choices.ts
          use-ctrl-held.ts
          use-list-edge-fade.ts
          use-minute-clock.ts
          use-sidebar-chat-reveal.ts
          use-sidebar-chat-rows.ts
          use-structured-session-phases.ts
          visible-chat-order.ts
        status-bar/
          StatusBarUsageArea.tsx
          status-bar-hidden-by-default.ts
        tab-group/
          TabGroupSplitLayout.tsx
        terminal/
          workbench/
            TerminalLegacyTerminalPanes.tsx
            use-terminal-workspace-store-bindings.ts
        terminal-pane/
          mounting/
            RelocatableTerminalMount.tsx  # 新規
            TerminalOverlaySlot.tsx
        ui/
          ButtonKeyHint.tsx
          badge.tsx
          button.tsx
          card.tsx
          command-list-variants.ts
          command.tsx
          context-menu.tsx
          dialog.tsx
          dropdown-menu.tsx
          flat-surface-classes.ts
          hover-card.tsx
          input.tsx
          menu-item.ts
          menu-surface.ts
          popover.tsx
          progress.tsx
          select.tsx
          sheet.tsx
          switch.tsx
          tabs.tsx
          textarea.tsx
          tooltip.tsx
          window-drag-region-style.ts
        usage-meter/
          UsageMeterChip.tsx
          UsageMeterPanel.tsx
          usage-meter-labels.ts
          usage-meter-model.ts
          use-usage-meter.ts
        worktree-jump/  # 配下はすべて新規
          palette-chrome.tsx
          palette-scope.ts
          use-palette-entries.ts
          worktree-jump-palette-surface.tsx
          rows/
            worktree-jump-palette-project-action-rows.tsx
      features/  # 配下はすべて新規
        thread-workspace/
          ThreadDiffList.tsx
          ThreadDiffPanel.tsx
          ThreadDiffPreview.tsx
          ThreadDockTabs.tsx
          ThreadSubagentList.tsx
          ThreadSubagentPanel.tsx
          ThreadTerminalPanel.tsx
          ThreadWorkspaceRow.tsx
          active-chat-thread.ts
          closed-terminal-tab-events.ts
          thread-diff-selection.ts
          thread-dock-layout.ts
          thread-dock-parse.ts
          thread-dock-store.ts
          thread-terminal-portal.ts
          thread-terminal-selection.ts
          thread-terminal-source.ts
          use-thread-diff-source.ts
          use-thread-dock-frame-sync.ts
          use-thread-subagent-rows.ts
      hooks/
        app-commands/
          workspace-shortcut-ipc-bridge.ts
      i18n/
        ja-overrides-catalog.ts
        ja.overrides.json
      lib/
        local-preference.ts
      store/
        terminals/
          retirement/
            retired-terminal-tab-state-sweep.ts
  scripts/
    capture-ui.mjs
    check-overrides.mjs
    find-stale-css-hooks.mjs
    generate-override-contracts.mjs
    launch-isolated-dev-app.mjs
    sync-upstream.mjs
    verify-fork-build.mjs
  .gitattributes
  .gitignore
  tsconfig.json
  tsconfig.node.json
  tsconfig.preload.json
  tsconfig.web.json
  upstream-base.txt
```

`overrides/` の外には、ルートの `electron.vite.config.js` だけを置く。

---

## 2. Phase 1: 配色トークン・`components/ui`・静かな外殻・使用量メーター・履歴

### 2.1 CSS トークン構成

Tailwind v4 は設定ファイルを持たず（[components.json#L4-L10](file:///C:/devs/github.com/hoshimiyacelica/orca/components.json#L4-L10)）、[main.css#L60-L232](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/assets/main.css#L60-L232) の `@theme inline` が `--color-*` を CSS 変数へ結び付けている。JS 入口が相対パスで import する `assets/main.css`（[main.tsx#L4](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/main.tsx#L4)）だけを差し替え、組み込み Dark テーマを選んだときに [ui-spec.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/ui-spec.md) §1.2 と §1.3 の Zeron の値を適用する。ライトテーマ（`:root`）の上流の値は変えない。

`overrides/renderer/src/assets/main.css`（現在ある）は、上流の `src/renderer/src/assets/main.css` に続けて `charcoal-tokens.css` と `shell-frame.css` を読み込み、renderer root（`./src/renderer`）の外のクラスも生成するため `@source '../';` を指定している。左サイドバーの部品は §2.1 の変数のクラスだけで描き、固定の色を持つ `sidebar-mock.css` は削除した。新しく足す変数を Tailwind のクラスで使えるようにする `@theme inline` もこのファイルに置く。次は中身の骨格である。

```css
@import '../../../../src/renderer/src/assets/main.css';
@import './charcoal-tokens.css';
@source '../';

@theme inline {
  --color-surface-hover: var(--surface-hover);
  --color-surface-pressed: var(--surface-pressed);
  --color-surface-filled: var(--surface-filled);
  --color-surface-selected: var(--surface-selected);
  --color-menu-selected: var(--menu-selected);
  --color-foreground-tertiary: var(--foreground-tertiary);
  --color-foreground-quaternary: var(--foreground-quaternary);
}
```

`overrides/renderer/src/assets/charcoal-tokens.css`（現在ある）は、ファイル名を変えずに中身を Zeron の値へ書き換える。現在の中身は旧仕様のチャコール 3 段（`#141414`、`#191919`、`#222222`）であり、置き換える。値と変数の対応は次のとおりとする。「新規」の変数は上流の `main.css` にないため、`.dark` と `:root` の両方で定義する。`:root` では、ライトテーマの見た目を変えないよう上流の近い変数（`--accent`、`--muted-foreground` など）を参照させる。

| ui-spec の役割                   | 値                                                       | 変数                                                                                                                |
| -------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| ウィンドウの地                   | `#0e0e10`                                                | `--background`、`--editor-surface`、`--tab-bar`                                                                     |
| 左サイドバーのカード             | `#19191a`                                                | `--sidebar`、`--worktree-sidebar`                                                                                   |
| 会話ペインのカード               | `rgba(237, 237, 239, 0.035)`                             | `--chat-canvas-mix: 3.5%`（`--background` の上で同じ色になる）                                                      |
| 浮動面                           | `#1b1b1ee0`                                              | `--popover`、`--floating-surface`。ぼかしと影は `FLOATING_SURFACE_CLASS`（§2.2）で付ける                            |
| 浮動面の縁                       | `#ffffff0d`                                              | `--floating-border-default`、`--menu-border-default`                                                                |
| 会話ペインのカードの縁、区切り線 | `#ffffff0a`                                              | `--border`、`--app-surface-divider`、`--menu-separator-default`                                                     |
| ホバー                           | `#ffffff0d`                                              | `--accent`、`--sidebar-accent`、`--worktree-sidebar-accent`、新規 `--surface-hover`                                 |
| 押下                             | `#ffffff17`                                              | 新規 `--surface-pressed`                                                                                            |
| 塗りのある部品                   | `#ffffff14`（ホバー `#ffffff1f`、押下 `#ffffff29`）      | `--secondary`、`--chat-user-message`、新規 `--surface-filled`、`--surface-filled-hover`、`--surface-filled-pressed` |
| 選択中                           | `#ebebeb24`                                              | 新規 `--surface-selected`                                                                                           |
| メニューとパレットの選択中       | `#ebebeb17`                                              | 新規 `--menu-selected`                                                                                              |
| バーのアイコンボタン             | ホバー `#ebebeb1c`、押下 `#ebebeb29`、アイコン `#949496` | 新規 `--bar-icon-hover`、`--bar-icon-pressed`、`--bar-icon`                                                         |
| 主文字                           | `#ededef`                                                | `--foreground` と各 `*-foreground`                                                                                  |
| 補助文字                         | `rgba(237, 237, 239, 0.6)`                               | `--muted-foreground`、`--chat-muted-foreground`                                                                     |
| 3 段目、4 段目、木の線           | 不透明度 `0.42`、`0.28`、`0.12`                          | 新規 `--foreground-tertiary`、`--foreground-quaternary`、`--tree-line`                                              |
| アクセント、フォーカス輪郭       | `#9277b0`、`rgb(146 119 176 / 0.6)`                      | 新規 `--brand-accent`、`--ring`、`--sidebar-ring`、`--worktree-sidebar-ring`                                        |
| チャットの状態                   | ui-spec §1.2 の 4 色                                     | 新規 `--chat-state-approval`、`--chat-state-question`、`--chat-state-unread`、`--chat-state-failed`                 |
| PR の状態                        | ui-spec §1.2 の 4 色                                     | 新規 `--pr-open`、`--pr-merged`、`--pr-closed`、`--pr-draft`                                                        |
| 差分の行数                       | `#34d399`、`#f87171`                                     | 新規 `--diff-added`、`--diff-removed`                                                                               |
| 警告、危険                       | `#facc15`、`#f87171`                                     | `--status-warning`、`--destructive`                                                                                 |
| 入力欄（ui-spec §4.4）の面と縁   | `#08080826`、`#c7d2de17`                                 | `--chat-composer-base`（`--chat-composer-mix: 0%` と組む）、`--chat-composer-border`                                |

上流の `main.css` は、`--chat-canvas` や `--chat-composer-border` などのチャットの派生値を `:root, .dark, .native-chat-appearance` で宣言し直している（[main.css#L945-L1022](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/assets/main.css#L945-L1022)）。そのため、`--chat-canvas-mix` のような元の値は `.dark` で上書きすれば会話ペインに届くが、`--chat-composer-border` のように派生値そのものを上書きする変数は `.dark .native-chat-appearance` にも書く。`@media (prefers-reduced-motion: reduce)` でトランジションとアニメーションを止める規則は残す。上流の git の装飾色（`--git-decoration-*`）は ui-spec に定めがないため変えない。プラグインテーマは `document.documentElement.style.setProperty` によりインラインスタイルで変数を上書きするため（[document-theme.ts#L145-L155](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/app-shell/appearance/document-theme.ts#L145-L155)）、利用時は組み込みの Dark テーマを選ぶ。

```css
.dark {
  --background: #0e0e10;
  --editor-surface: #0e0e10;
  --tab-bar: #0e0e10;
  --foreground: #ededef;
  --card-foreground: #ededef;
  --popover: #1b1b1ee0;
  --popover-foreground: #ededef;
  --floating-surface: #1b1b1ee0;
  --floating-border-default: #ffffff0d;
  --menu-border-default: #ffffff0d;
  --menu-separator-default: #ffffff0a;
  --secondary: #ffffff14;
  --secondary-foreground: #ededef;
  --muted-foreground: rgb(237 237 239 / 0.6);
  --accent: #ffffff0d;
  --accent-foreground: #ededef;
  --border: #ffffff0a;
  --app-surface-divider: #ffffff0a;
  --ring: rgb(146 119 176 / 0.6);
  --sidebar: #19191a;
  --sidebar-foreground: #ededef;
  --sidebar-accent: #ffffff0d;
  --sidebar-ring: rgb(146 119 176 / 0.6);
  --worktree-sidebar: #19191a;
  --worktree-sidebar-foreground: #ededef;
  --worktree-sidebar-accent: #ffffff0d;
  --worktree-sidebar-ring: rgb(146 119 176 / 0.6);
  --surface-hover: #ffffff0d;
  --surface-pressed: #ffffff17;
  --surface-filled: #ffffff14;
  --surface-filled-hover: #ffffff1f;
  --surface-filled-pressed: #ffffff29;
  --surface-selected: #ebebeb24;
  --menu-selected: #ebebeb17;
  --bar-icon: #949496;
  --bar-icon-hover: #ebebeb1c;
  --bar-icon-pressed: #ebebeb29;
  --foreground-tertiary: rgb(237 237 239 / 0.42);
  --foreground-quaternary: rgb(237 237 239 / 0.28);
  --tree-line: rgb(237 237 239 / 0.12);
  --brand-accent: #9277b0;
  --chat-state-approval: #e9a64b;
  --chat-state-question: #93a3fe;
  --chat-state-unread: #5dc496;
  --chat-state-failed: #f9837b;
  --pr-open: #73c580;
  --pr-merged: #ad98fe;
  --pr-closed: #f9837b;
  --pr-draft: #aaaab0;
  --diff-added: #34d399;
  --diff-removed: #f87171;
  --status-warning: #facc15;
  --destructive: #f87171;
  --chat-canvas-mix: 3.5%;
  --chat-user-message: #ffffff14;
  --chat-user-border-mix: 0%;
  --chat-composer-mix: 0%;
  --chat-composer-base: #08080826;
  --chat-muted-foreground: rgb(237 237 239 / 0.6);
}

.dark,
.dark .native-chat-appearance {
  --chat-composer-border: #c7d2de17;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### 2.2 `components/ui` 20 ファイル差し替え計画

上流の `src/renderer/src/components/ui/` 配下には、テストと fixture を除いて **57 ファイル** 存在する。このうち固定色・影・ぼかし・密度を調整する **20 ファイル** と、`command.tsx` が読み込む `command-list-variants.ts` を対象とし、トークン参照のみの **36 ファイル** は CSS トークン継承のみで対応する。

**部品ファイルの書き直し**

対象 20 ファイルと `command-list-variants.ts` は、旧仕様のチャコールの値で書き直したファイルが `overrides/renderer/src/components/ui/` に現在ある。Phase 1 では、これらを ui-spec §1 の値で書き直す。見た目の規則は部品のクラスに直接持たせる。同じフォルダーの `window-drag-region-style.ts`（現在ある）は上流に同名のファイルがない補助で、`context-menu.tsx`・`dropdown-menu.tsx`・`popover.tsx`・`sheet.tsx` が `withNoDragRegion` を読み込む。CSS で部品の見た目を上書きするファイルは置かない。上流の部品は呼び出し側の `className` を `cn()`（tailwind-merge）で最後に合成するので、呼び出し側の指定は書き直した部品のクラスより優先される。

共通のクラスは `overrides/renderer/src/components/ui/flat-surface-classes.ts`（現在ある）に定義し、各部品はこのファイルから読み込む。現在の定数は旧仕様の値（影なし、ぼかしなし、`h-6` を含む高さ）を持つため、次の値に書き換える。`overrides/` のほかの部品（`sidebar-chats/` など）も、高さはこのファイルの `CONTROL_HEIGHT` だけを使い、部品ごとの高さの定数を持たない。

| 定数                     | 役割と値                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `FLOATING_SURFACE_CLASS` | 浮動面。`bg-popover`、縁 1px `border-[#ffffff0d]`、ぼかし `backdrop-blur-[16px]`、影 `shadow-[0_12px_32px_#00000080]`（ui-spec §1.2） |
| `FIELD_SURFACE_CLASS`    | テキスト入力欄。枠線を付けない（ui-spec §1.3 の枠線の箇所に含まれないため）。面の色は §5 の未確認事項とする                           |
| `FOCUS_RING_CLASS`       | キーボードフォーカス時だけの 2px の `--ring` 輪郭（`focus-visible:ring-2 focus-visible:ring-ring`）                                   |
| `INVALID_CLASS`          | `aria-invalid` の輪郭。色は `--destructive`                                                                                           |
| `ROW_HIGHLIGHT_CLASS`    | メニューの行。ポインターのホバーは `bg-surface-hover`、キーボードで選んだ行は `bg-menu-selected`                                      |
| `OVERLAY_CLASS`          | ダイアログとシートの背面（`bg-black/40`）。ui-spec に定めがないため変えない                                                           |
| `CONTROL_HEIGHT`         | ui-spec §1.4 の 3 段階。`sm` `h-7`（28px）、`md` `h-8`（32px）、`lg` `h-10`（40px）。現在の `regular`・`small`・`field` は廃止する    |
| `ICON_CONTROL_SIZE`      | アイコンボタンの大きさ。`sm` の `size-7` だけとし、現在の `small`（`size-6`）は廃止する                                               |

上流が書き直したファイルを変えると、`sync-upstream.mjs` が作る PR の本文に、その変更が確認項目として載る。上流の変更を読み、書き直したファイルに手で取り込んでから PR をマージする。

`check-overrides.mjs` の CSS 属性検査は、`overrides/renderer/src` の CSS が `data-slot`・`data-variant`・`data-size` をセレクタに使う場合だけ働く。部品を CSS で上書きしない現在は、検査対象がない。

**公開 API 互換規則**

- ファイルを差し替える部品は、上流のすべての名前付き／既定エクスポートおよび Props 型を維持する（`overrides/scripts/check-overrides.mjs` で機械検証）。
- `cva` の `variant` と `size`、`data-slot` などの属性、Radix の部品構成、イベント処理は、上流にあるものを 1 つも削除しない。変えるのはクラスと装飾だけにする。上流の `button.tsx` には `variant` が 36 種、`size` が 29 種ある（`upstream-base.txt` の基準コミット時点）。
- 見た目の基準は ui-spec §1 とする。面と面の区切りは明度で表し、枠線は ui-spec §1.3 の箇所だけに置く。浮動面だけにぼかしと影を付ける。操作部品の高さは `CONTROL_HEIGHT` の `28px`・`32px`・`40px` のどれかにする。高さを固定している `size` は、現在の高さ以上で最も近い段階へ上げる（`24px` の `sm`・`xs`・`icon-sm` などは `28px`）。`h-auto` の `size`（`inlineText`・`inlineInherit`）は変えない。本文の行の中に置く `chip`・`chip-padded`・`chip-flush`（いずれも `16px`）と `xs-compact`（`20px`）を 3 段階に含めるかは §5 の未確認事項とする。

**対象 20 ファイルの変更内容**

すべて `overrides/renderer/src/components/ui/` に置く。`command.tsx` が読み込む `command-list-variants.ts` も、選択行の色と高さを変えるため書き直す。

| ファイル                                  | 変更内容                                                                                                                                                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `menu-surface.ts`                         | `FLOATING_SURFACE_CLASS` にし、上流の多層の影と `border-menu-border` を ui-spec §1.2 の影と縁に置き換える                                                                                                                            |
| `menu-item.ts`                            | 行を `ROW_HIGHLIGHT_CLASS` にし、既定の行、`compact`、`header-chip` をすべて `sm`（28px）にする。区切り線は `1px #ffffff0a`（`bg-border`）                                                                                           |
| `dropdown-menu.tsx`・`context-menu.tsx`   | 浮動面を `menu-surface.ts` の定義にそろえ、ダーク専用の行の色を外す。開閉のアニメーションを外す（ui-spec §1.5）                                                                                                                      |
| `popover.tsx`・`hover-card.tsx`           | `FLOATING_SURFACE_CLASS` にし、開閉のアニメーションを外す                                                                                                                                                                            |
| `select.tsx`                              | トリガーを `FIELD_SURFACE_CLASS` にし、高さを `default`・`sm`・`xs` すべて `sm`（28px）にする。展開面は `FLOATING_SURFACE_CLASS`、項目は `sm`                                                                                        |
| `command.tsx`・`command-list-variants.ts` | 面を `FLOATING_SURFACE_CLASS` にし、選択行を `bg-menu-selected`、コマンドの行を `md`（32px）、検索欄を `lg`（40px）にする。コマンドパレットだけ `180ms` で拡大しながら表示する（ui-spec §1.5、§3.9）                                 |
| `tooltip.tsx`                             | `FLOATING_SURFACE_CLASS` にし、`showArrow` の既定を `false`、`sideOffset` の既定を `4` にする                                                                                                                                        |
| `dialog.tsx`・`sheet.tsx`                 | 本体の枠線を外す（ui-spec §1.3 の枠線の箇所に含まれないため）。背面は `OVERLAY_CLASS`。本体の面の色と影は §5 の未確認事項とする                                                                                                      |
| `card.tsx`                                | 枠線と影を外し、区切りを面の明度で表す。`notice` は notice 用の変数の枠線と面を保つ                                                                                                                                                  |
| `tabs.tsx`                                | 一覧の背景を透明にし、選択タブを `bg-surface-selected` にする。タブの高さは `sm`                                                                                                                                                     |
| `switch.tsx`                              | オン状態を `bg-foreground/80` にし、つまみの影を外す                                                                                                                                                                                 |
| `progress.tsx`                            | 既定の高さを `3px`、トラックを `bg-secondary` にする                                                                                                                                                                                 |
| `button.tsx`                              | 高さを固定している `size` を上の規則で 28px・32px・40px に寄せる。`ghost` 系のホバーを `bg-surface-hover`、押下を `bg-surface-pressed` にし、影とホバー時の枠線を外す。`destructive` は `bg-destructive text-destructive-foreground` |
| `badge.tsx`                               | ui-spec §1.4 の高さの対象（操作部品）に含まれないため高さは変えない。影を外し、`destructive` を `bg-destructive text-destructive-foreground` にする                                                                                  |
| `ButtonKeyHint.tsx`                       | 枠線を `border-current/20` にする                                                                                                                                                                                                    |
| `input.tsx`・`textarea.tsx`               | `FIELD_SURFACE_CLASS` にし、ダーク専用の背景指定を外す。`input` の高さは §5 の未確認事項とする                                                                                                                                       |

**トークン継承のみの残余 36 ファイル**

`accordion.tsx`, `activity-portal-container.tsx`, `breadcrumb-button.tsx`, `button-group.tsx`, `checkbox.tsx`, `collapsible.tsx`, `color-picker.tsx`, `dialog-layout-context.ts`, `dialog-parts.tsx`, `label.tsx`, `LoadingSpinner.tsx`, `local-only-menu-hint.tsx`, `menu-item-blocked-reason.tsx`, `menu-item-closing-focus.ts`, `menu-pointer-exit-close.ts`, `menu-pointer-highlight.ts`, `month-calendar.tsx`, `notice-close-button.tsx`, `portal-container-context.ts`, `prevent-secondary-menu-selection.ts`, `radio-group.tsx`, `repo-multi-combobox.tsx`, `scroll-area.tsx`, `security-surface.tsx`, `separator.tsx`, `shared-animation-clock.ts`, `ShortcutKeyCombo.tsx`, `slider.tsx`, `sonner.tsx`, `toast-height-change.ts`, `toaster-modal-layer.ts`, `toggle.tsx`, `toggle-group.tsx`, `truncated-sidebar-label.tsx`, `use-overlay-focus-scope.ts`, `virtualized-list.tsx`

### 2.3 静かな外殻と `Ctrl+K`

[AppWorkspaceShell.tsx#L141-L171](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/app-shell/AppWorkspaceShell.tsx#L141-L171) が描画する二次画面（`settings`, `skills`, `plugins`, `artifacts`, `tasks`, `automations`, `activity`, `space`, `mobile`）を維持しつつ、サイドバー上部の常設画面ボタンを非表示化し、`Ctrl+K`（`worktree.palette`、[definitions-core-1.ts#L35-L42](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/keybindings/definitions-core-1.ts#L35-L42)）へ遷移導線を集約する。

左端レイル（`AppRail`）は、上流の [app-rail-layout.ts#L4-L14](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/app-rail/app-rail-layout.ts#L4-L14) の `selectAppRailVisible` が `settings.experimentalAppRail === true` のときだけ表示する実験機能である。差し替えたシェルは `AppRail` を描かない。設定の `experimentalAppRail` が有効でもレイルのページで左の一覧が消えて戻せなくならないように、`overrides/renderer/src/components/app-rail/app-rail-layout.ts` で `selectAppRailVisible` を常に `false` にする。レイルの有無に依存する `selectAppRailWidth`、`selectRailPageHidesWorkspaceList`、`selectWorkspaceListOpen` も同じファイルで、レイルなしの値を返す。ほかのエクスポートは `@upstream/` から名前を明示して再 export する。

| 差し替えファイル                           | 内容                                                                                                                                                                                                                                                                       |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/sidebar/chrome/SidebarNav.tsx` | 何も表示しない `<div hidden />` を描画し、`shouldShow*` の 5 関数は `@upstream/` から再輸出する（[SidebarNav.tsx#L20-L49](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/chrome/SidebarNav.tsx#L20-L49)）                             |
| `components/cmd-j/quick-actions.ts`        | 上流項目（[quick-actions.ts#L84-L249](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/cmd-j/quick-actions.ts#L84-L249)）の末尾に二次画面 9 種への遷移アクションと、ステータスバーの表示を切り替えるアクション（`toggle-status-bar`）を追加する |

2 つとも現在ある。`quick-actions.ts` の形は次のとおりである。上流の名前は `CREATE_WORKSPACE_QUICK_ACTION_ID`、`runBrowserWorkspaceAction`、`runWorkspaceAction`、`CmdJQuickActionRunResult`、`CmdJQuickAction` を 1 つずつ再輸出する。

```ts
import type { LucideIcon } from 'lucide-react'
import type { AppState } from '@/store/types'
import type { CmdJQuickAction } from '@upstream/components/cmd-j/quick-actions'

type ShellPageId = Exclude<AppState['activeView'], 'terminal'>

type ShellPage = {
  id: ShellPageId
  titleKey: string
  englishTitle: string
  icon: LucideIcon
  open: () => void
}

declare const SHELL_PAGES: readonly ShellPage[]
declare function toggleStatusBarAction(): CmdJQuickAction
export const getCmdJQuickActions: () => CmdJQuickAction[]
```

`getCmdJQuickActions` は `createLocalizedCatalog` で作り、上流の項目、`SHELL_PAGES` の 9 項目、`openSessionHistoryAction()`、`toggleStatusBarAction()` の順に並べる。`SHELL_PAGES` は 9 画面の表で、見出しには上流の翻訳キーを使う。アクションの検索語は、翻訳後の見出し、英語名、`open <英語名>`、画面 ID である。上流の並べ方はクエリが 2 文字以上のときだけアクションを出すが（[palette-results.ts#L272](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/cmd-j/palette-results.ts#L272)）、検索語がないときは §3.9 の `use-palette-entries.ts` が使えるアクションを一覧の末尾に足す。

遷移処理は `tasks`, `automations`, `artifacts`, `skills`, `plugins`, `mobile` では `activateRailDestination(id)`（[app-rail-destinations.ts#L81-L92](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/app-rail/app-rail-destinations.ts#L81-L92)）を呼び、`space` と `activity` では `navigateFromRail`（[app-rail-navigation.ts#L145-L147](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/app-rail/app-rail-navigation.ts#L145-L147)）経由で各 store アクションを呼び出し、Settings の未保存破棄確認を迂回しない。`settings` は表示中でなければ `openSettingsPage()` を呼ぶ。`openSpacePage()` は `window.api.workspaceSpace.openWindow` があれば別ウィンドウを開く（[ui-slice-view-actions.ts#L74-L79](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/store/slices/ui/ui-slice-view-actions.ts#L74-L79)）。

`SidebarNav` は上流のナビゲーション行をすべて隠すだけで、Phase 2 でも変えない。ui-spec §3.1 の上段の行（`新しいチャット`、`検索`、`ボット`）は、差し替えた `components/sidebar/chrome/SidebarHeader.tsx` の `TopRow` が描く。

- 各行は `md`（32px）の 1 行のリストの行で、左に `16px` のアイコン、右端にショートカットを 3 段目の文字色で置く。ホバー中は `bg-surface-hover`、押下中は `bg-surface-pressed` にする。
- `新しいチャット` は `open-project-new-chat.ts` の `openNewChat()` を呼び、§3.3 の空ドラフトを開く。実行先は `resolveThreadDraftTarget` が決める。右端には `workspace.create` の割り当てのうち Shift を含まない最初のもの（既定では `Mod+N`）を `formatNewChatShortcutLabel` で表示する。グループの見出しの `+` は、プロジェクトでは `openProjectNewChat(repo)`、ワークツリーでは `openNewChatInWorkspace(id, hostId)`、フォルダーワークスペースでは `openNewChatInFolderWorkspace(id)` を呼び、どれも見出しの実行先で空ドラフトを開く。
- `検索` は `openModal('worktree-palette')` で §3.9 のコマンドパレットを開き、`worktree.palette` の割り当てを表示する。
- `ボット` は `useBotsEnabled()` が `true` のときだけ表示し、`sidebar-bots-mode.ts` の `useSidebarBotsMode` が持つ開閉（`orca.overrides.sidebarChats.botsOpen`）を切り替える。開いている行は `aria-pressed` で `bg-surface-selected` にする。開いている間、`SidebarHeader` は絞り込みの行と隠している旨の 1 行を描かない。

ui-spec §2.3 の残りの項目は、次のファイルで現在ある。

- **ステータスバーを既定で隠す**: `components/status-bar/status-bar-hidden-by-default.ts` の `hideStatusBarByDefault()` が、`localStorage` の `orca.overrides.statusBar.hiddenByDefault` が `true` でなければ、永続化した UI の読み込み（`persistedUIReady`）を待って `setStatusBarVisible(false)` を 1 回だけ呼び、その記録を書く。呼び出し元は差し替えた `hooks/app-commands/workspace-shortcut-ipc-bridge.ts` である。同じファイルの `onToggleStatusBar` と、上の `toggle-status-bar` のアクションが表示を切り替える。
- **Bots の区分と下端のツールバー**: 差し替えた `components/sidebar/SidebarBotsSplit.tsx` は、上流の一覧の上に置く Bots の区分を `<div hidden />` にする。プロジェクトの一覧の枠（`SidebarProjectsListSlot`）は、ボットの一覧を開いている間、チャットの一覧を `hidden` で隠し（スクロール位置を保つため）、上流の `SidebarBotsSection` を同じ枠に描く。下端の帯は §2.4 の `SidebarToolbar.tsx` が描く。
- **チャットの一覧の横に出る上流のカード**: 差し替えた `setup-script-prompts/SetupScriptPromptCard.tsx` と `workspace-card/template/WorktreeCardsIntroNotice.tsx` は `null` を返し、チャットの一覧の横にカードを出さない。

### 2.4 使用量メーター設計

サイドバー下端の [SidebarToolbar.tsx#L20](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/chrome/SidebarToolbar.tsx#L20) を差し替える。現在の差し替え（`overrides/renderer/src/components/sidebar/chrome/SidebarToolbar.tsx`）は、上流のツールバーのボタンを描かず、`sidebar-mock.css` の `.foot`（上端に `1px` の区切り線）の中に `UsageMeterChip` と、歯車のアイコンと「Settings」のラベルを並べた行のボタン（押すと、設定の画面でなければ `openSettingsPage()`）を描く。ui-spec §3.1 の下端の帯に合わせ、区切り線を `1px #ffffff0a` にし、設定の行を `sm` のアイコンボタン（ラベルなし、ツールチップ「設定」に `app.settings` の割り当てがあればその表記を添える）に変える。ステータスバーの使用量エリアは、現在ある `overrides/renderer/src/components/status-bar/StatusBarUsageArea.tsx` が空の伸縮領域に置き換えている。

`UsageMeterChip` は、帯の幅いっぱいの `md`（32px）のボタン 1 つに、各アカウントの `14px` のマークと使用率を `12px` 間隔で並べる。枠線と背景を置かず、ホバー中とポップオーバー表示中だけ `bg-surface-hover` にする。文字は `11px` の 3 段目の文字色とし、警告と危険の閾値に達した使用率だけを状態色にする。main / preload は変更せず、既存の `window.api.rateLimits`（[rate-limits-bridge.ts#L12-L51](file:///C:/devs/github.com/hoshimiyacelica/orca/src/preload/api/agent-usage/rate-limits-bridge.ts#L12-L51)）および `useAppStore` の `RateLimitSlice`（[rate-limits.ts#L10-L26](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/store/slices/usage/rate-limits.ts#L10-L26)）からデータを購読する。`usage-meter/` の 5 ファイル（`UsageMeterChip.tsx`、`UsageMeterPanel.tsx`、`usage-meter-labels.ts`、`usage-meter-model.ts`、`use-usage-meter.ts`）は現在ある。以下の対応表、更新の仕様、型は現在の実装のとおりである。上の見た目は、現在の `sidebar-mock.css` の `.foot .meter`（高さ `30px`、`14px`、ホバー中は `.ob` の `--acc: #222222`）から変える。

#### `RateLimitState` 12 スロットとの対応

| `RateLimitState` キー | `ProviderRateLimits.provider` | 備考                                                                                                                       |
| --------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `claude`              | `'claude'`                    | `inactiveClaudeAccounts` と合わせて複数行表示                                                                              |
| `codex`               | `'codex'`                     | `inactiveCodexAccounts` と合わせて複数行表示                                                                               |
| `opencodeGo`          | `'opencode-go'`               | `RateLimitState`（camelCase）と `provider`（kebab-case）のキー差を変換関数で吸収                                           |
| `kimi`                | `'kimi'`                      | 既存値があれば表示                                                                                                         |
| `antigravity`         | `'antigravity'`               | `buckets` から `group` が `Gemini ` で始まる要素へ絞り込む。`antigravityAccounts` は上流で廃止され常に空配列のため使わない |
| `minimax`             | `'minimax'`                   | 既存値があれば表示                                                                                                         |
| `grok`                | `'grok'`                      | 既存値があれば表示                                                                                                         |
| `cursor`              | `'cursor'`                    | 既存値があれば表示                                                                                                         |
| `copilot`             | `'copilot'`                   | `primaryBucketName` に `COPILOT_AIC_BUCKET_NAME` を指定する                                                                |
| `zcode`               | `'zcode'`                     | 既存値があれば表示                                                                                                         |
| `muse`                | `'muse'`                      | 既存値があれば表示                                                                                                         |
| `deepseek`            | `'deepseek'`                  | 既存値があれば表示                                                                                                         |

この 12 スロットは、上流の `ProviderRateLimits['provider']` の 12 種と一致する。`RateLimitState` にスロットのないプロバイダは対象外とし、既存データが存在するプロバイダのみを描画する。

#### チップ期間フォールバック・並べ替え・更新仕様

- **期間フォールバック（`resolveDisplayedWindow`）**: 利用者が右クリックメニューで選択した期間（`session` または `week`、保存先 `localStorage` `orca.overrides.usageMeter.chipWindow`）がそのエントリに存在しない場合、存在するもう片方の期間を代替表示してチップの空白を防ぐ。
- **並べ替えと永続化**: `@dnd-kit/sortable`（[package.json#L262-L263](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L262-L263)）の `useSortable` とグリップ要素での `Alt+ArrowUp` / `Alt+ArrowDown` キー操作に対応し、順序を `localStorage` `orca.overrides.usageMeter.order` に永続化する。
- **閾値と非アクティブ表示**: 警告 `0.8`（80%）、危険 `0.95`（95%）を `usageMeterLevel` で判定する（上流の 80%/90% 関数は変更しない）。同一プロバイダに複数アカウントがあり `active === false` の行は `opacity-50` で表示する。
- **再描画・再取得**: 30 秒ごとの tick（`USAGE_METER_TICK_MS = 30_000`）および [useResetCountdownClock.ts#L18-L42](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/status-bar/usage/useResetCountdownClock.ts#L18-L42) でカウントダウン表示を更新し、`document.visibilityState === 'visible'` かつ前回取得から 300 秒経過時に `refreshRateLimits()` を呼ぶ。ポップオーバーを開いた際は `refreshRateLimits()` に加えて `fetchInactiveClaudeAccountUsage()` と `fetchInactiveCodexAccountUsage()` を呼ぶ。
- **ポップオーバーと右クリックメニュー**: `PopoverContent side="top" align="start"` で最大 4 行分の高さとし、幅は `--radix-popover-trigger-width` に合わせる。プログレスバーは高さ `3px`、track `bg-foreground/10` とする。右クリック `ContextMenu` でチップ表示期間の切替と「プロバイダーの設定」（[usage-provider-settings-target.ts#L4-L33](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/status-bar/usage/usage-provider-settings-target.ts#L4-L33) 経由で `openSettingsTarget` 呼び出し）を提供する。

```ts
import type { ManagedAccountDisplayNames } from '@shared/agent-accounts/managed-account-display-names'
import type {
  ProviderRateLimits,
  RateLimitState
} from '@shared/agent-usage/rate-limits/rate-limit-types'

export type UsageMeterWindowKind = 'session' | 'week'
export type UsageMeterLevel = 'accent' | 'warning' | 'danger'

export type UsageMeterWindow = {
  kind: UsageMeterWindowKind
  usedFraction: number
  resetsAt: number | null
}

export type DisplayedWindowResolution = {
  window: UsageMeterWindow
  isFallback: boolean
}

export type UsageMeterEntry = {
  key: string
  provider: ProviderRateLimits['provider']
  title: string
  accountName: string | null
  active: boolean
  sharesProvider: boolean
  windows: readonly UsageMeterWindow[]
  error: string | null
}

export const USAGE_METER_WARNING_FRACTION = 0.8
export const USAGE_METER_DANGER_FRACTION = 0.95
export const USAGE_METER_TICK_MS = 30_000
export const USAGE_METER_REFRESH_MS = 300_000
export const USAGE_METER_VISIBLE_ROWS = 4
export const USAGE_METER_ROW_METRICS = {
  padding: 8,
  name: 20,
  meter: 24,
  meterGap: 6,
  listGap: 2
} as const
export const USAGE_METER_IDLE_OPACITY = 0.5
export const USAGE_METER_WINDOW_KINDS: readonly UsageMeterWindowKind[] = ['session', 'week']

export function normalizeRateLimitProviderId(
  stateKey: keyof Pick<
    RateLimitState,
    | 'claude'
    | 'codex'
    | 'opencodeGo'
    | 'kimi'
    | 'antigravity'
    | 'minimax'
    | 'grok'
    | 'cursor'
    | 'copilot'
    | 'zcode'
    | 'muse'
    | 'deepseek'
  >
): ProviderRateLimits['provider']

export function resolveDisplayedWindow(
  windows: readonly UsageMeterWindow[],
  preferred: UsageMeterWindowKind
): DisplayedWindowResolution | null

export function projectUsageMeterEntries(
  state: RateLimitState,
  names?: ManagedAccountDisplayNames
): UsageMeterEntry[]

export function usageMeterLevel(usedFraction: number): UsageMeterLevel

export function usageMeterPercent(usedFraction: number): number

export function orderUsageMeterEntries(
  entries: readonly UsageMeterEntry[],
  savedOrder: readonly string[]
): UsageMeterEntry[]

export function moveUsageMeterKey(
  savedOrder: readonly string[],
  visibleKeys: readonly string[],
  key: string,
  to: number
): string[]

export function usageMeterRowHeight(entry: UsageMeterEntry): number

export function usageMeterPanelHeight(entries: readonly UsageMeterEntry[]): number

export function useUsageMeterOrder(): readonly [
  readonly string[],
  (next: readonly string[]) => void
]
export function useUsageMeterChipWindow(): readonly [
  UsageMeterWindowKind,
  (next: UsageMeterWindowKind) => void
]
export function useUsageMeterRefresh(panelOpen: boolean): void

export function UsageMeterChip(): React.JSX.Element | null
export function UsageMeterPanel(props: {
  entries: readonly UsageMeterEntry[]
  onMove: (key: string, to: number) => void
  onOpenProviderSettings: () => void
}): React.JSX.Element
```

### 2.5 Agent セッション履歴（`AiVaultPanel`）1 行化

[AiVaultPanel.tsx#L274-L399](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/right-sidebar/ai-vault/panel/AiVaultPanel.tsx#L274-L399) 本体は差し替えず、見出し・件数バー・行部品・仮想高さ定数の 4 ファイル差し替えと要約用ユーティリティ 1 ファイル追加で常設見出しを 2 行、閉じた行を `32px` 1 行に圧縮する。

| 対象ファイル                                                               | 契約・役割                                                                                                                                               |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/right-sidebar/ai-vault/panel/AiVaultPanelHeader.tsx`           | 27 項目の `AiVaultPanelHeaderProps` を維持し、検索欄（`flex-1`、高さ `28px`）・絞り込みポップオーバー（既定変更時のみ件数表示）・更新ボタンを 1 行へ集約 |
| `components/right-sidebar/ai-vault/session-list/AiVaultSessionListBar.tsx` | 上流の 3 export を維持し、高さ `20px` の件数表示＋アイコンのみの並び順ボタンへ圧縮                                                                       |
| `components/right-sidebar/ai-vault/session-list/AiVaultSessionRow.tsx`     | 34 項目の `VaultSessionRowProps` を維持し、閉状態 `32px` 1 行・クリック展開時詳細表示へ変更                                                              |
| `components/right-sidebar/ai-vault/session-list/ai-vault-virtual-rows.ts`  | `@upstream/` を再輸出し、`VAULT_SESSION_ROW_HEIGHT = 32` を上書き                                                                                        |
| `components/right-sidebar/ai-vault/session-list/plain-session-text.ts`     | Markdown 記号を除去して 1 行タイトルおよび最大 240 文字の平文要約を生成                                                                                  |

```ts
import type { AiVaultSession } from '@shared/ai-vault/contracts/ai-vault-types'

export function stripInlineMarkdown(text: string): string
export function sessionSummaryText(session: AiVaultSession): string | null
export function sessionRowTitle(title: string): string
```

**行の表示状態仕様**

- **閉じた状態（`32px`・`px-3`・`gap-2`）**: 左にプロバイダ／エージェントアイコン（`14px`、`liveState !== 'done'` の場合は右下に状態点）、中央に Markdown 除去済み 1 行タイトル（`truncate`）、右端に相対時刻を表示する。hover・キーボードフォーカス時のみ右端に `SessionRowTrailingActions` を重ねて表示し、`startResumeDrag` および右クリック `SessionActionMenuItems` を維持する。
- **開いた状態（`onToggleDetails` によるトグル）**: タイトル（最大 2 行）の下に Markdown 除去済み要約（最大 3 行、`text-muted-foreground`）、メタ情報行（メッセージ数・モデル名・サブエージェント数）、アカウント行（`11px`・3 段目の色）、下部操作行（「開く」＋「その他」メニュー）を展開する。「その他」メニューの先頭には、上流 `SessionInlineDetails` と同じ表示・無効条件で「ワークツリー／フォルダーで再開」「新規タブで再開」を置く。会話が保存されていない行（`isAiVaultSessionResumableContent` が偽）では、要約の代わりに「会話が保存されていません」の注記を表示する。検索一致行（`searchHit` あり）では要約の代わりに上流 `AiVaultSearchEvidence` を描画し、`/resume` ピッカー用途（`onPick` 指定時）ではクリック即選択として展開・メニューを抑止する。

---

## 3. Phase 2: 1 行ヘッダ・アクティビティ表示と整理した表示・下書きとピルの入力欄・末尾キュー・右ペイン・サイドバーの幅・コマンドパレット・会話の見た目

### 3.1 パンくずヘッダと中央スレッド表示保持

[AppWorkspaceShell.tsx#L173-L341](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/app-shell/AppWorkspaceShell.tsx#L173-L341) のエクスポート契約を保ち、タイトルバーを高さ `44px` の `ShellHeader` に置き換える。ヘッダは左端のウィンドウ領域、左トグル、`Project / Thread` パンくず、ページの操作、`Ctrl+K` ボタン、件数バッジ付きのサブエージェント開閉ボタン、右トグルを並べる。ヘッダの下には、左サイドバー・会話ペイン・右カードを角丸 `12px`・間隔 `12px` のカードとして並べる。色は ui-spec §1.2 に従う。右カードと右トグルは、チャット画面では選択中のチャットの右ドック、ワークスペース画面では右サイドバーに対応する（§3.5）。

チャット画面とワークスペース画面の区別は、`app-shell/shell-center-mode.ts` の `selectWorktreeCenterMode` が決める。タブグループが分割されておらず、開いているタブが構造化チャットのときだけチャット画面になり、会話ペインのカードにタブ列を出さない。分割しているとき、または開いているタブが端末・エディター・ブラウザーなどのときは、ワークスペース画面としてタブ列を出す。ワークスペース画面へは `Ctrl+K` のパレットから入る。

| 対象ファイル                                                               | 変更内容                                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app-shell/AppWorkspaceShell.tsx`                                          | `AppRail`、タイトルバーの行、右上に浮く右サイドバーのトグルを描かず、`ShellHeader` とカードの行を描く。ウィンドウ操作ボタン `WindowControls` は [App.tsx#L166](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/App.tsx#L166) が描くため、差し替えの対象ではない |
| `app-shell/chrome/workspace-chrome-metrics.ts`                             | `WORKSPACE_TOP_CHROME_HEIGHT` を `44` にして、ボードとダッシュボードのドロワーを 44px のヘッダの下から開く                                                                                                                                                                       |
| `components/right-sidebar/activity-bar/right-sidebar-top-activity-bar.tsx` | 右カードの上端に閉じるボタンだけの行を作らず、タブの行を 1 行目に置く。右カードの開閉はヘッダの右トグルで行う                                                                                                                                                                    |
| `components/sidebar-chats/sidebar-chat-rows-context.tsx`                   | `SidebarChatRowsProvider` が行の配列を 1 回だけ作り、サイドバーの一覧とヘッダのパンくずが `useSidebarChatRows` で同じ配列を読む                                                                                                                                                  |
| `components/tab-group/TabGroupSplitLayout.tsx`                             | チャット画面では `TabGroupSplitNodeTree` に `tabStrip="external"` を渡す。サイドバーとの継ぎ目の線と 4px のドラッグ帯は、どの画面でも描かない                                                                                                                                    |
| `main/window/main-window/main-window-visual-lifecycle.ts`                  | `TITLEBAR_CSS_CENTER` を `22` にして、macOS の信号機ボタンを 44px の行の中心に置く                                                                                                                                                                                               |

次の 4 ファイルは、現在の上流のコードのままで目的を満たすため、差し替えない。

- [TerminalTitlebarTabs.tsx#L66](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/terminal/workbench/TerminalTitlebarTabs.tsx#L66): タブ列をタイトルバーへ出すのは、タブグループが 1 つもない旧形式のときだけである。出し先の `#titlebar-tabs` は、差し替えたシェルが描かないため、何も描かれない。
- [TabGroupPanel.tsx#L114](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/tab-group/TabGroupPanel.tsx#L114): `tabStrip` の `'external'` が既にある。値を渡す側の `TabGroupSplitLayout.tsx` を差し替える。
- [RetainedPaneHost.tsx#L102](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/tab-group/retained-pane/RetainedPaneHost.tsx#L102): グループ本体の `anchor-name` を追うため、タブ列を描かなければ本体がカード全体になる。
- [StructuredAgentSessionPaneOverlayLayer.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/pane/routing/StructuredAgentSessionPaneOverlayLayer.tsx): メインウィンドウでは [TerminalWorktreeSplitSurface.tsx#L112](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/terminal/workbench/TerminalWorktreeSplitSurface.tsx#L112) が `useWindowChatSurface` を渡すため、この層は構造化チャットを描かない。チャットはウィンドウ単位の `NativeChatSurfaceHost` が描く。

### 3.2 アクティビティ表示の区分と「完了」の区分

アクティビティ表示（[ui-spec.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/ui-spec.md) §3.2、§3.3）は、統合タブ目録（[tab-types.ts#L18-L101](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/workspace-layout/tab-groups/tab-types.ts#L18-L101)）を基礎として [structured-agent-session-status-feed.ts#L1-L52](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/runtime/native-chat/status/structured-agent-session-status-feed.ts#L1-L52) と Activity 状態（[use-agent-pane-threads.ts#L56-L76](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/activity/threads/use-agent-pane-threads.ts#L56-L76)）を重ね合わせる。行は §3.6 の `buildSidebarChatRows` が作る 1 本の配列を使い、アクティビティ表示と整理した表示は並べ方だけを変える。サイドバーには検索欄を置かず、チャットの検索は §3.9 のコマンドパレットで行う。

**状態と優先順位**: ui-spec §3.2 の表に合わせ、`優先` の区分は承認待ち → 入力待ち → 失敗 → 未読の完了 → 実行中の順に並べる。同じ状態の中では最新活動日時の新しい順、同値は `StructuredThreadAddress` のキー順とする。状態を判定できない行は `idle` とし、期間の区分へ振り分ける。

アクティビティ表示は、`sidebar-chats/` の次のコードが作る。

- `sidebar-chat-rows.ts` の `threadInboxState` が、`AgentListStatus` の `'blocked'`・`'permission'` を承認待ち、`'waiting'` を入力待ち、`'failed'` と起動の失敗を失敗、`'working'`・`'monitoring'` と起動中を実行中にし、残りを未読か `idle` にする。同時に当てはまる状態は `INBOX_STATUS_ORDER`（承認待ち、入力待ち、失敗、未読、実行中）の先のものを使う。`rowStateOf` は、中央で開いている行の未読を `idle` にし、`idle` の行で子セッションが実行中なら実行中にする。
- `sidebar-chat-projections.ts` の `buildActivitySections` が、行を `優先`、選んだ期間の区分（`今日`、`昨日`、`過去 7 日間`、`過去 30 日間`）、`それ以前`、`完了` の区分に入れる。表示しない期間の行は、次に表示されている期間に入る。
- 区分は `sidebar-list-plan.ts` の `planSidebarList` が整理した表示と同じ木にし、`SidebarListNodes.tsx` と `SidebarListSection.tsx` が描く。区分の開閉は `orca.overrides.sidebarChats.activitySections` に、期間の選択は `orca.overrides.sidebarChats.periods` に保存する。
- ピン留めは ui-spec の行にないため削除した（`pinnedFirst`、`togglePin`、`PinIcon`、`orca.overrides.sidebarChats.pinned` の読み取り）。

以下は設計時の型である。完了の記録は `ThreadCompletion` にせず、`SidebarChatDoneRecord`（行のキーから、完了にしたときの `lastActivityAt` への対応）のままにした。

```ts
export type StructuredThreadAddress = Readonly<{
  target: RuntimeClientTarget | null
  workspaceId: string
  sessionId: string
  tabId: string
}>

export type ThreadInboxState =
  | Readonly<{ kind: 'attention'; reason: 'approval' | 'question' }>
  | Readonly<{ kind: 'failed' }>
  | Readonly<{ kind: 'unread' }>
  | Readonly<{ kind: 'running' }>
  | Readonly<{ kind: 'idle' }>

export type ActivityPeriod = 'today' | 'yesterday' | 'last7Days' | 'last30Days'

export type ActivitySectionId = 'priority' | ActivityPeriod | 'older' | 'completed'

export type ActivitySection = Readonly<{
  id: ActivitySectionId
  rows: readonly SidebarChatRow[]
}>

export type ThreadCompletion = Readonly<{
  activity: { kind: 'host'; revision: number } | { kind: 'legacy'; observedAt: number }
}>

export function buildActivitySections(input: {
  rows: readonly SidebarChatRow[]
  completions: ReadonlyMap<string, ThreadCompletion>
  shownPeriods: ReadonlySet<ActivityPeriod>
  now: number
}): readonly ActivitySection[]
```

`StructuredThreadAddress` と `ThreadInboxState` は現在の `sidebar-chat-rows.ts` にあり、上のとおりの形をしている。`ThreadInboxState` への `'failed'` の追加以外は変えない。`ActivityPeriod` 以下は新しい型で、`buildActivitySections` とともに `sidebar-chat-projections.ts` に置く。`ThreadCompletion` は、`sidebar-chat-marks.ts` の完了の記録の値にする。現在の記録 `SidebarChatDoneRecord`（行のキーから、完了にしたときの `lastActivityAt` への対応）は `sidebar-chat-projections.ts` にあり、`isRowDone` は `lastActivityAt` が記録値以下の行を完了とみなす。

**区分の規則**

1. **区分の順と空の区分**: `buildActivitySections` は `優先`、表示中の期間の区分、`それ以前`、`完了` の順に区分を返す。行が 0 件の区分は返さず、見出しも描画しない。
2. **期間の振り分け**: 状態を持たず完了でもない行を、`lastActivityAt` と `now` から期間の区分へ振り分ける。`shownPeriods` にない期間の行は、その次に表示されている期間へ入れ、どの期間にも入らない行は `それ以前` へ入れる。期間の境界（暦日か経過時間か）は §5 の未確認事項とする。現在の `activitySections` は暦日で分けている。
3. **区分の開閉と期間の表示の保存**: 開閉状態は `localStorage` の `orca.overrides.sidebarChats.activitySections`（新規）に、表示する期間は `orca.overrides.sidebarChats.periods`（新規）に、現在ある `overrides/renderer/src/lib/local-preference.ts` の `usePersistedState` で保存する。`完了` の開閉は、現在の `orca.overrides.sidebarChats.doneOpen` からこの記録へ移す。初期状態は ui-spec §3.2 のとおり `優先`・`今日`・`昨日`・`過去 7 日間` を開き、`過去 30 日間`・`それ以前`・`完了` を閉じる。期間はすべて表示する。閉じている区分は見出しの右端に件数を出す。
4. **完了にする操作**: 実行中ではない行のホバー中とフォーカス中だけ、状態のアイコンの位置に `sm` の「完了にする」ボタンを重ねる。押すと行のキーと `ThreadCompletion` を、現在と同じ `orca.overrides.sidebarChats.done` に記録する。`ThreadCompletion` の値は、ホストの単調増加活動番号を使える場合は `revision`、旧ホストでは観測時刻とする。保存済みの数値の記録は `legacy` の観測時刻として読む。現在は、`sidebar-chat-row-parts.tsx` の `RowActions` が、実行中かどうかにかかわらず「Mark as done」（`CheckCircleIcon`）とピン留めの 2 つのボタンを `.hact` にまとめて出し、`markDone(row.key, row.lastActivityAt)` を呼ぶ。
5. **中央で開いているチャットを完了にしたとき**: アクティビティ表示の並び順で次の未完了のチャット（なければ空ドラフト）を開き、`sonner` の `toast` で Undo を出す。Undo は完了の記録を消し、元のチャットを開き直す。
6. **自動復帰**: 完了の行で、新しいユーザー送信、承認待ちか入力待ちの発生、実行開始、または記録値より新しい活動番号を観測したら、記録を消して元の区分へ戻す。旧ホストでは状態遷移と確認できるテキスト更新で判定する。完了の行のホバー中とフォーカス中には「受信箱に戻す」ボタンを出し、押すと記録を消す。このボタンは現在の `RowActions` に「Move back to inbox」（`RestartIcon`）としてある。現在の自動復帰は、`isRowDone` が `lastActivityAt` の更新を見るだけである。
7. **行を開く**: 行のクリックは、現在ある `openSidebarChat(address)`（`open-sidebar-chat.ts`）を使う。この関数は `activateAndRevealWorkspace`（[worktree-activation.ts#L301-L328](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/lib/workspace/activation/worktree-activation.ts#L301-L328)）と `activateStructuredAgentSessionTab`（[structured-agent-session-tab-activation.ts#L32-L60](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/lib/agent-session/structured-agent-session-tab-activation.ts#L32-L60)）を同じ `target` で呼び、後者には `flashPane: true` を渡す。
8. **部品**: アクティビティ表示と整理した表示は、`sidebar-list-plan.ts` の `planSidebarList` が作る 1 つの木を `SidebarListNodes.tsx` で描く。区分の見出しは `SidebarListSection.tsx`、グループの見出しは `SidebarGroupHeader.tsx`、`さらに N 件を表示` は `SidebarListPager.tsx` が描く。`SidebarActivitySection.tsx`、`SidebarProjectsSection.tsx`、`SidebarProjectRow.tsx`、`SidebarActivityRow.tsx`、`sidebar-chat-spinners.tsx` と `SidebarDoneBar` は削除した。区分の見出しは `sm`（28px）、`11px`・medium の 3 段目の文字色とする。状態のアイコンは現在ある `SidebarChatStatusGlyph.tsx` を ui-spec §3.2 の `16px` のアイコン（承認待ちの盾、入力待ちの疑問符、失敗の感嘆符、未読の完了のチェック、実行中の段階回転スピナー `1.3s`・`steps(26)`）に書き換える。現在は、承認待ちと入力待ちで文字ラベル（`.appr`）とアイコンを並べ、未読の完了にチェックのアイコン（`DoneStatusIcon`）、実行中に 3×3 の点の波（`WaveSpinner`、`1.2s`・`steps(24)`）を出す。プロジェクトの行は、実行中のチャットを含むと点字のスピナー（`BrailleSpinner`、`0.8s`・`steps(10)`）を出す。

### 3.3 即座に書ける新規ドラフト、ピルの入力欄、単色アイコン付きモデル選択（`ModelProviderIcon.tsx`）

#### ショートカット分岐・ドラフト・送信動作

- **`Mod+N` と `Mod+Shift+N`**: 上流の `workspace.create` は `Mod+N` と `Mod+Shift+N` の両方を既定の割り当てに持ち（[definitions-core-1.ts#L65-L72](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/keybindings/definitions-core-1.ts#L65-L72)）、メインプロセスが `ui:openNewWorkspace` を送る。差し替えた `shared/keybindings/window-shortcut-policy.ts` の `resolveWindowShortcutAction` は、Shift を押していない `workspace.create` を `{ type: 'openNewWorkspace', draft: true }` にする。差し替えた `main/window/main-window/main-window-shortcut-actions.ts` は、この操作のときだけ `ui:openNewWorkspace` に `{ draft: true }` を付けて送る。差し替えた `preload/api/window-ui/ui-bridge-state-and-menu-commands.ts` の `onOpenNewWorkspace` は、引数を `{ draft?: true }` に読み直してから渡す。`workspace-shortcut-ipc-bridge.ts` は、`draft` があり、`activeView` が `terminal` で、`activeModal` が `new-workspace-composer` でなく、ドラフトが開いている（`readThreadDraft() !== null`）か `activeWorktreeId` があるときだけ `opensNewChatFromShortcut` が真になって `openNewChat()` を呼び、それ以外は上流と同じく `openNewWorkspaceFromShortcut` を呼ぶ。ドラフトを開いている間は Landing 画面でも `Mod+N` は入力欄へフォーカスを戻し、ドラフトがなく `activeWorktreeId` もない Landing 画面では、Landing の「Create worktree」の表示のとおり、ワークスペースの作成画面を開く。1 つのキー入力から送るのは 1 つの IPC だけなので、ドラフトとワークスペースの作成は同時に起きない。`Mod+Shift+N`、ほかの画面の `Mod+N`、ドラフトのない Landing 画面の `Mod+N`、コマンドパレットからは、ワークスペースの作成画面を開く。ブラウザのページにフォーカスがあるときの `Mod+N` は、上流の `browser-guest-shortcut-dispatch.ts` が `draft` なしで送るため、ワークスペースの作成画面を開く。
- **実行先の決定**: `thread-draft-target.ts` の `resolveThreadDraftTarget` が、ui-spec §4.1 の順で `ThreadDraftTarget` を決める。範囲のドロップダウン（§3.6）で非表示でないプロジェクトを 1 つだけに絞り込んでいればそのプロジェクト（理由 `scope`）、そうでなければ `activeWorktreeId` のワークスペースのプロジェクト（理由 `recent`）とする。`activeWorktreeId` がフォルダーワークスペースのときは、そのフォルダーワークスペースを実行先にする。プロジェクトの実行先は、`sidebar-chats/project-chat-worktree.ts` に移した `projectChatWorktree` で、プロジェクトのホストのアーカイブしていないワークツリーのうちメインのワークツリー（なければ先頭）を選ぶ。グループの見出しの `+` は、`projectDraftTarget`、`worktreeDraftTarget`、`folderDraftTarget` で見出しの実行先を作る（理由 `group`）。決められない場合は `{ kind: 'unselected' }`（理由 `none`）とし、本文の入力は許して送信だけを止める。見出しの実行先のボタンからは、非表示でないプロジェクトとアーカイブしていないフォルダーワークスペースを選べる（理由 `picked`）。
- **ドラフトの状態**: `thread-draft-store.ts` が、開いているドラフト 1 つ（`ThreadDraftState`）を `useSyncExternalStore` 用のストアに持つ。中身は、`id`、実行先、理由、エージェント、モデルの選択、利用者がモデルか推論レベルを選んだかどうか（`explicitSelection`）、そのほかの選択肢（権限など）、フォーカスの要求の回数である。`open-thread-draft.ts` の `openThreadDraft` は、同じ実行先のドラフトが開いていればフォーカスだけを要求し、違えば新しいドラフトに置き換える。置き換えるときは、記録したバックグラウンドのタブの ID を消す。実行先を指定しない `openNewChat()`（`Mod+N` と `新しいチャット`）は、ドラフトが開いていれば `focusThreadDraft()` でフォーカスだけを要求し、実行先とモデルの選択を保つ。ドラフトを開いている間は、中央の画面、`activeWorktreeId`、そのワークスペースのアクティブなタブ、作成中のワークスペースのどれかが変わるとドラフトを閉じる。この監視は `thread-draft-navigation-guard.ts` の `createThreadDraftNavigationGuard` が持ち、`Enter` の実行先の切り替えと起動、および `Mod+Enter` の起動の同期の区間（`keepThreadDraftOpenDuring`）は止め、区間の直後に基準値を取り直す。構造化チャットのバックグラウンド起動は、ホストの受け入れの後にタブを作るため、この区間の外でタブがアクティブになることがある。差し替えた `structured-agent-session-provisional-tab.ts` は、バックグラウンドの起動が作るチャットのタブの ID（`structuredLaunchSlotTabId`）を `thread-draft-background-launch.ts` に記録し、ガードは、画面、ワークスペース、作成中のワークスペースが同じままで、直前にアクティブなタブがなく、アクティブなタブだけが記録済みの ID に変わったときに、その ID を消費して基準値を取り直し、ドラフトを閉じない。記録にない ID への変化では閉じる。エージェントを後から決める問い合わせ（`resolveAgentLater`）の答えは、ドラフトの `id` と実行先が問い合わせの開始時と同じときだけ使い、通知も同じ条件で出す。`openSidebarChat` も、チャットを開く前にドラフトを閉じる。
- **即座に書ける状態**: `AppWorkspaceShell.tsx` は、`activeView` が `terminal` の間 `ThreadDraftSurface` を描く。`ThreadDraftSurface` は、ドラフトがあるときだけ中央の画面の上に重ねて、見出し「`<実行先>` で何をしますか？」、実行先を選んだ理由、`NativeChatComposer` を描き、フォーカスの要求が増えた次のフレームで本文の欄へフォーカスする。入力欄の `draftScopeKey` は `thread-draft-scope.ts` の `threadDraftScopeKey` で実行先ごとに決め（`thread-draft:<workspaceId>`、実行先がないときは `thread-draft:unselected`）、上流の入力欄のドラフトストアに本文を保存する。このため、あるワークスペースの未送信の本文は別のワークスペースのドラフトへ持ち越されない。ピルの実行先ボタンで実行先を変えると、入力欄は変えた先の領域に切り替わる。変える前の領域の本文が空でなく、変えた先の領域が空であれば、`changeThreadDraftTarget` が `moveThreadDraftContent` で、本文、文書（`document`）、貼り付けたテキストのファイル（`pastedTextFiles`）を変えた先の領域へ移してから、変える前の領域を空にする。変えた先に本文があれば、どちらの領域も変えない。ドラフトを開いている間は右ドックを開かない（`threadPaneKey` を `null` にする）。添付は受け付けず（`acceptsImages: false`）、添付があると送信しない。
- **モデル初期値の解決順**: `resolveDraftModel` は、`projectDefault`、`activeChat`、`lastUsed` の順に候補を調べ、`isAvailable` を満たす最初の候補を返す。推論レベルだけが満たさないときは、同じモデルで推論レベルを省いた選択を返す。どれも満たさないときは `providerDefault` を返す。`openThreadDraft` は次の値を渡す。プロジェクトの明示既定の設定は上流にないため、`projectDefault` は渡さない。`activeChat` は、開く直前のアクティブなタブのチャットで入力欄が表示していたモデルと推論レベル（差し替えた `NativeChatComposer.tsx` が `recordChatModelSelection` でタブごとに記録する）である。`lastUsed` は、ローカルのホストの実行先のときだけ、設定の起動時の既定（`structuredLaunchSeedOptions`）から作る。`isAvailable` は、実行先で検出したエージェントと、ホストのモデルカタログの記録（`readHostModelCatalogSnapshot`）で判定する。カタログがまだないときは利用できるとみなす。エージェントは `readNewAgentTabDefault` で決め、決まらないときは `resolveDefaultAgentForWorktreeNewTab` の答えを待ってから選択を決める。それまでは送信を止める。利用者がピルでモデルか推論レベルを選んだあとは、実行先を変えても選択を変えない。
- **送信**: 入力欄の `Enter` は `mode: 'foreground'`、`Mod+Enter` は `mode: 'background'` で `send-thread-draft.ts` の `sendThreadDraft` を呼ぶ。送信ごとに `requestId` を作り、`threadDraftLaunchArgs` が、エージェント、実行先のワークスペースとホスト、`preferredSurface: 'chat'`、本文、`activate`、モデルと推論レベルとそのほかの選択肢（`chatSessionOptions`）を `launchAgentInNewTabWithOutcome` の引数にする。`launchAgentInNewTabWithOutcome` は構造化チャットの起動（[structured-agent-session-launch.ts#L172-L240](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/lib/agent-session/launch/structured-agent-session-launch.ts#L172-L240)）へ進む。`foreground` は、`keepThreadDraftOpenDuring` の中で `activateAndRevealWorkspace` により実行先を開き、`captureAgentTabLaunchContext` のタブのグループとフォーカスの意図を付けて `activate: true` で起動する。起動できたとき（`threadDraftLaunched` が真）だけ `settleThreadDraftSend`（`thread-draft-send-outcome.ts`）がドラフトを閉じる。起動を拒否されるか実行先を開けなかったときは、別のワークスペースへの送信でも実行先の切り替えでドラフトが閉じないため、ドラフトと本文をそのまま残す。`background` は `activate: false` で起動し、起動できたらドラフトの `id` を新しくして、同じ実行先の空のドラフトにフォーカスを戻す。上流の構造化チャットの起動経路（`launch-agent-in-new-tab-structured-route.ts`）は `activate: false` を `beginStructuredAgentSessionProvisionalLaunch` へ渡さず、チャットのタブを開いてしまう。そのため `sendThreadDraft` は、`launchAsBackground` で `background` の `requestId` を `thread-draft-background-launch.ts` に記録し、起動が `beginStructuredAgentSessionProvisionalLaunch` に届かないとき（結果が `null`、`refused`、`local-terminal`、または例外）は記録を消す。差し替えた `lib/agent-session/structured-agent-session-provisional-tab.ts` が、記録のある `plan.requestId` の起動に `activate: false` を付けて上流の関数を呼ぶ。既存チャットの送信キーとキューの操作（[use-native-chat-composer-keydown.ts#L73-L214](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/composer/editor/use-native-chat-composer-keydown.ts#L73-L214)）は変えない。
- **ポップオーバーの面と推論レベルの列**: `NativeChatSessionOptionPickers.tsx` は、`PopoverContent` に `OPTION_POPOVER_SURFACE_CLASS`（`rounded-[12px] border-floating-border bg-floating-surface backdrop-blur-[16px]`）を付け、上流の `--floating-surface` と `--floating-border` のトークンでライトテーマと Dark テーマの両方の浮動面にする。上流の `NativeChatSessionOptionRows.tsx` が相対インポートで読み込む `NativeChatEffortControl.tsx` を差し替え、上流と同じ 3 つのエクスポート（`NativeChatEffortControl`、`NativeChatNoEffortSlider`、`NativeChatEffortChipPlaceholder`）と引数を保ったまま、`NativeChatEffortSlider` の代わりに `ToggleGroup`（`type="single"`、Radix により `role="radiogroup"` と `role="radio"`、`aria-checked`）で段のボタンを並べる。列は `CONTROL_HEIGHT.sm`、`rounded-lg`、`bg-surface-filled` とし、選んでいる段は新しいトークン `--segment-selected`（`charcoal-tokens.css` の `:root` で `var(--background)`、`.dark` で `var(--surface-selected)`、`main.css` の `@theme inline` で `--color-segment-selected`）で塗る。ライトテーマでは `--surface-filled` と `--surface-selected` がどちらも `#f5f5f5` になり選んだ段が見えないため、別のトークンにしている。段は `effortSliderLevels` の `stops` をそのまま使い、選ぶ段は上流と同じく `ultracode` のときは `effortLevelUnderUltracode(stops, remembered)`、それ以外は `currentValue ?? 既定の段` とする。押した段が現在値と同じで Ultracode がオフのとき、書き込み中のとき、値がないときは `onSet` を呼ばない。Ultracode は `Toggle` のチップで、オンとオフの値は上流と同じ式で決める。段にない現在値（`arguments` など）は押せないチップで表示する。推論レベルがないか、前のモデルから残した行（`gone`）では、`aria-disabled` の空の列に理由を表示する。`NativeChatEffortChipPlaceholder` は、Fast は上流の `Toggle variant="chip"`、Ultracode は差し替えたチップと同じクラスで描き、上流の行の幅を保つ。ポップオーバーを要求された選択肢で開いたときのフォーカスは、`[aria-checked="true"]` の段へ移す。
- **推論レベル保持と `Shift+Tab`**: 現在の `NativeChatSessionOptionPickers.tsx` は、モデルと推論レベルの選択（`set`）でポップオーバーを閉じない。閉じるのは、値を持たない操作（`act`）、ハーネスの切り替え、`Esc`、外側のクリックだけで、閉じたときのフォーカスは既存の `useNativeChatPickerFocusReturn` が戻す。`Shift+Tab` は `NativeChatComposerField.tsx` の `editorKeyDownCapture` が `use-native-chat-effort-shift-tab.ts` の `useNativeChatEffortShiftTab` を先に呼んで処理する。この関数は、押されたのが修飾キーのない `Shift+Tab` で、IME の変換中ではなく、補完のメニューが閉じており、メッセージの編集中ではないとき、かつ `category === 'thought_level'` の選択肢が設定可能で（稼働中は `transport === 'agent-session'` のときだけ）、`effortSliderLevels` の段が重複を除いて 2 つ以上あるときに限り、`effortCycleStep`（`native-chat-effort-cycle.ts`）が決めた値を `surface.setOption` で書き、`preventDefault()` してキーを使い切る。`effortCycleStep` は、基準を `currentValue ?? 既定の段`（`default` か `__text_action_default__` の段）とし、`valueSource` が `unknown` でも `currentValue` を捨てず、`nextEffortLevel`（重複を除いた段の次へ進み、末尾から先頭へ戻り、基準が段にないなら先頭を返し、段が 2 つ未満なら `undefined`）で次の段を求める。基準が `ultracode` か `arguments` のときは何も書かずにキーだけ使い切り、段が 2 つ未満のときはキーを使わない。起動時のプロンプトの欄（`launchPrompt`）では `blocked` にして使わない。段が 2 つ未満か推論レベルの選択肢がないときは、キーを使わずブラウザーのフォーカス移動に任せる。書き込み中の値は `use-native-chat-session-option-picks.ts` の `useNativeChatSessionOptionPicks`（キー `session-option-picks`）で保持し、`NativeChatViewTabContext` の中のタブのチャットではピッカーと同じ記録を共有する。ドラフトの `setOption` は `updateThreadDraft` を同期で呼ぶため、`NativeChatViewTabContext` の外のドラフトでは書き込み中の値を共有しない。書き込み中の連打は無視する。新しいドラフト（`ThreadDraftSurface`）でも同じ入力欄を使うため、モデルを選んで推論レベルが出た後は同じ動作になる。

```ts
export type DraftModelSelection =
  | { kind: 'provider-default'; agent: TuiAgent }
  | { kind: 'model'; agent: TuiAgent; modelId: string; effort?: string }

export type ThreadDraftWorkspaceTarget = Readonly<{
  kind: 'workspace'
  workspaceId: string
  hostId: ExecutionHostId
  label: string
}>

export type ThreadDraftTarget = { kind: 'unselected' } | ThreadDraftWorkspaceTarget

export type ThreadDraftReason = 'scope' | 'recent' | 'group' | 'picked' | 'none'

export type ThreadDraft = Readonly<{
  id: string
  target: ThreadDraftTarget
  selection: DraftModelSelection
  options: Readonly<Record<string, string>>
  input: Readonly<{ text: string }>
}>

export type SendableThreadDraft = ThreadDraft & { target: ThreadDraftWorkspaceTarget }

export function resolveDraftModel(input: {
  projectDefault?: DraftModelSelection
  activeChat?: DraftModelSelection
  lastUsed?: DraftModelSelection
  providerDefault: DraftModelSelection
  isAvailable: (selection: DraftModelSelection) => boolean
}): DraftModelSelection

export function threadDraftSendable(draft: ThreadDraft): draft is SendableThreadDraft

export function threadDraftLaunchArgs(input: {
  draft: SendableThreadDraft
  mode: 'foreground' | 'background'
  requestId: string
  context?: Pick<LaunchAgentInNewTabArgs, 'groupId' | 'focusIntent'>
}): LaunchAgentInNewTabArgs

export function resolveThreadDraftTarget(source: ThreadDraftTargetSource): {
  target: ThreadDraftTarget
  reason: ThreadDraftReason
}

export function sendThreadDraft(input: {
  draft: SendableThreadDraft
  mode: 'foreground' | 'background'
  requestId: string
}): AgentTabLaunchOutcome
```

上の型と純粋関数は `overrides/renderer/src/features/thread-draft/thread-draft-model.ts` と `thread-draft-target.ts` にあり、`sendThreadDraft` は `send-thread-draft.ts` にある。実行先は、`RuntimeClientTarget` ではなく、起動の引数 `workspaceExecutionHostId` にそのまま渡せる `ExecutionHostId` で持つ。`sendThreadDraft` は、上流の `launchAgentInNewTabWithOutcome` の結果をそのまま返す。

#### ピルの入力欄とピルの下の行

ui-spec §4.4 は、モデル、アカウント、権限の選択をピルの中に置き、ピルの下の行を実行先と数値の指標だけに使う。上流の入力欄は次の構成である。

- 入力欄の外枠は `NativeChatComposerField`（`composer/editor/NativeChatComposerField.tsx`）が描き、枠線つきの角丸 `rounded-xl` の箱にしている（[NativeChatComposerField.tsx#L252-L265](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/composer/editor/NativeChatComposerField.tsx#L252-L265)）。
- 箱の中の操作の行は `NativeChatComposerActions`（`composer/controls/NativeChatComposerActions.tsx`）が `left`（`attach`、`permissions`、`plan`、`goal` など）と `right`（`model`、`context`、`dictation` など）の 2 列として組み、`NativeChatComposerToolbar` に渡す（[NativeChatComposerActions.tsx#L222-L313](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/composer/controls/NativeChatComposerActions.tsx#L222-L313)）。コンテキストの使用量のリング（`NativeChatContextUsageRing`）は、この `right` の中にある。
- 箱の下の行は `NativeChatComposerPane` が `NativeChatComposerDetails`（中身は `NativeChatComposerWorkspace`）として描く（[NativeChatComposerPane.tsx#L363-L365](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/composer/NativeChatComposerPane.tsx#L363-L365)）。

ユーザーが決めた内容は次のとおりである。

- **アカウントのチップ**: Claude と Codex のチャットで、チャットの実行先のホストにサインイン済みのアカウントが 2 つ以上あるときに表示する。表示するのはホストで選択中のアカウントの名前で、色の点は付けない。押すとステータスバーと同じアカウント切り替えのメニューを開く。会話の途中のチャットでも表示し、実行中のセッションの扱いは `claudeAccountSwitchRunningSessions` に従う。
- **ピルの下の行**: 実行先のチップを 1 つだけ置き、フォルダーかワークツリーのアイコンと `プロジェクト › ブランチ` を表示する。ホスト名はリモート、SSH、WSL のホストのときだけ先頭に付け、パスはツールチップに出す。上流のブランチの切り替えと Slack への転送の項目は置かない。Antigravity のサインインのチップは右側の指標の前に残す。

この構成に対して、次のファイルを `overrides/renderer/src/components/` の下に同名で置く（いずれも新規）。

| ファイル                                                                        | 変更内容                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `native-chat/composer/native-chat-composer-pill-state.ts`                       | ピルの部品が共有する `NativeChatComposerPillState`（`conversationStarted` と、アカウントを読むホストの `accountHost: RuntimeClientTarget \| null`）の context を定義する                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `native-chat/composer/NativeChatComposer.tsx`                                   | 上流の部品を context で包む。`conversationStarted` は会話の履歴のメッセージが 1 件以上あること。`accountHost` は、ワークツリーの作成中に用意したチャット（`pendingCreationId` あり）では `pendingChatAccountOwner` の `hostId` から決め、決まるまでは `null` にする。それ以外は transport の `runtimeEnvironmentId` から決める（`null` ならローカル）。transport のない端末のチャットと、宛先のボットを選んでいないボットのグループチャット（`optionSnapshot` が空）では `null` にする。ローカルのチャットで、`createNativeChatComposerWorkspaceSelector` で読んだ作業のパスが WSL のパスのときも `null` にする（`chatAccountHost`）。transport はセッションの distro を持たず、Claude と Codex の構造化セッションは distro の中の場所に対応しないため、組を決めずに隠す |
| `native-chat/composer/editor/NativeChatComposerField.tsx`                       | 外枠をピルにする。上流と同じ `native-chat-composer-gutter` と `max-w-(--chat-content-max-width)` で会話の列にそろえて中央に置き、縁 `1px #c7d2de17`、面 `#08080826` にぼかし `16px`、角丸 `26px`、影なしにする。ピルをコンテナクエリの基準（`@container/composer-pill`）にする。本文の欄は最小の高さ `76px`、余白は上と左右 `16px`・下 `4px`、`14px`・行の高さ `22px`、プレースホルダーは 3 段目の文字色とする。送信のボタンは `--composer-send` の面にし、粗いポインターでは `data-composer-primary` のボタンを `40px` にする。メッセージの編集で使う箱は上流のままにする                                                                                                                                                                                               |
| `native-chat/composer/controls/NativeChatComposerActions.tsx`                   | 操作の行（高さ `42px`）を、添付の `+`、権限のチップ、余白、アカウントのチップ、モデルのチップ、マイク、送信の順に並べ直す。`context` の項目はこの行から外す。アカウントのチップに `focusComposer` を渡す                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `native-chat/composer/controls/NativeChatPillPermissionPicker.tsx`              | ピルの権限のチップ。上流の `NativeChatComposerPermissionPicker` は `appearance="icon"` を固定で渡し、外から変えられないため、同じ記述子の読み取りで `appearance="compact"` を渡す。ピルの幅が `480px` 以下のときは名前と矢印を隠してアイコンだけにし、粗いポインターでは `44px` 以上にする                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `native-chat/composer/controls/composer-pill-chip.ts`                           | チップ（`sm`・角丸 `8px`・`12px` medium の 3 段目の文字色、ホバー中は補助文字色）のクラスを定義し、権限、アカウント、モデルのチップで共有する                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `native-chat/session/options/controls/NativeChatSessionOptionPickerTrigger.tsx` | モデルのチップの見た目にする。アイコンは `12px`、推論レベルは 4 段目の文字色、矢印は `10px` とする。アイコンは `ProviderMonochromeIcon`（`12px`）とし、`agent` と `modelId` から `resolveModelVendorGlyph` で決める                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `native-chat/composer/controls/NativeChatComposerAccountChip.tsx`               | アカウントのチップ。設定に保存された管理アカウントが、チャットのランタイムの組に 1 つもないローカルと WSL の所有者では、アカウント一覧の読み取りを始めずに描かない。それ以外は、ステータスバーと同じく `useAccountOwnerUsage`、`useProviderAccountList`、`getOwnerAccountRows` でホストのアカウントを読み、その組のサインイン済みの行が 2 つ未満なら描かない。メニューは `ClaudeSwitcherMenu` と `CodexSwitcherMenu` をそのまま使い、使用量のランタイムをチャットのランタイムに固定した `ownerUsage` を渡す。詰めた表示では `UserRound` のアイコンを出し、メニューが閉じてトリガーにフォーカスが戻ったときは本文の欄へ移す                                                                                                                                               |
| `native-chat/composer/controls/composer-account-group.ts`                       | ローカルのチャットが WSL のパスで作業するときにチップを隠すための `chatAccountHost`、チャットのランタイム（WSL のホストならその distro、それ以外はホスト）、使用量のランタイムをそれに固定した `ownerUsage`（読み取りが別のランタイムのものなら読み取りを外す）、組のサインイン済みの行の数、組に保存された管理アカウントの数を返す                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `status-bar/usage/ProviderDetailsMenu.tsx`                                      | 上流の `ProviderDetailsMenu` を包み、`chat-pinned-provider-menu.ts` の `ChatPinnedProviderMenuContext` が値を持つときは、`chatPinnedMenuProps` でメニューを開くボタンをその描画に置き換え、`topContent`（使用量のランタイムの切り替え）を外す。アカウントのチップはこの context で、ステータスバーと同じメニューをランタイムの切り替えなしで開く                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `native-chat/composer/controls/NativeChatComposerDetails.tsx`                   | ピルの下 `8px` の `sm` の行にする。左に実行先のチップ、右に Antigravity のサインインのチップと `NativeChatContextUsageRing` を置く。実行先は `createNativeChatComposerWorkspaceSelector` で読み、ホスト名をローカル以外のホストと WSL のパスのときだけ付ける。実行先のチップと Antigravity のチップは上流と同じく `nativeChatComposerDetails` が有効なときだけ描き、無効で使用量もないときは行を描かない。Antigravity のチップは高さを `sm` にし、名前は `FadingText` で右端をフェードさせて切る。使用量は `structuredTransport.contextUsage` を `summarizeContextUsage` で集計する。リングの下地は `--context-ring-track` とする                                                                                                                                        |
| `native-chat/antigravity-auth/NativeChatAntigravityAuthChip.tsx`                | 上流の部品のコピーとして上書きし、名前の文字を `FadingText` で描く。上流の部品は文字を `textClassName` の `span` で描き、外から差し替えられないためコピーにする                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `native-chat/composer/controls/native-chat-context-usage-level.ts`              | 使用率から `normal`、`warning`（`75%` 以上）、`danger`（`90%` 以上）を返す                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `native-chat/composer/controls/native-chat-composer-placeholder.ts`             | プレースホルダーを、新規ドラフトでは「Orca で何でも頼めます」、会話の途中では「追加の変更を頼む…」にする                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

色のトークンは `charcoal-tokens.css` に `--composer-send`（ダークでは `#ececee`）と `--context-ring-track`（ダークでは `#ffffff2e`）を加え、`main.css` の `@theme inline` で Tailwind の色にする。`--composer-send` は `.plugin-security-chrome` の中で `var(--primary)` に宣言し直し、承認のピルの主ボタンがセキュリティのトークン（`--orca-security-primary` と `--orca-security-primary-foreground`）の組になるようにする。ダークの値は `--primary` から決まるため、`#ececee` は `.dark` の 1 か所だけにある。

#### 承認のピル

構造化されたチャットの承認は、上流の `NativeChatStructuredSession.tsx` が `NativeChatStructuredPromptCard` で入力欄の位置に表示し、その間は入力欄を描かない。承認の内容は、journal の承認（`AgentJournalApprovalItem`）を `chatApprovalFromJournal` で変換した `ChatApproval`（`src/shared/native-chat/input/native-chat-interactive-prompt.ts`）から読む。選択肢はプロバイダが決める一覧で、`intent` が `reject` で始まる選択肢に `declines` が付く。Claude は `Allow`、`Allow for this session`、`Deny` の順（`claude-structured-prompt-items.ts`）で送る。Codex は、プロバイダが送る `availableDecisions` の順に選択肢を作り、送られないときだけ `Allow`、`Allow for this session`、`Deny`、`Stop` の順にする（`codex-structured-prompt-items.ts` の `codexApprovalOptions`）。Codex の `Stop` には `declines` が付かない。Codex の MCP elicitation の承認では、`cancel` が `Deny`（`reject_once`）になる（同ファイルの `codexMcpToolApprovalItem`）。ACP の permission request は、選択肢の順と ID をエージェントからそのまま受け取る（`acp-timeline-requests.ts`）。Pi の confirm は `Yes`、`No` の順（`rpc-extension-dialogs.ts`）で、どちらも構造化された承認としてピルに届く。答えは選択肢の ID だけで、文章では答えられない（`AgentSessionPromptResponse` の `{ kind: 'option', optionId }`）。

| ファイル（`overrides/renderer/src/components/` 配下）    | 役割                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `native-chat/prompts/composer-approval-view.ts`          | `approvalFitsComposerPill` は、`startupDialog`、`neutralOptions`、`subject`（計画、ページを開く承認、この版が知らない種類）のどれもなく、先頭の選択肢が拒否でなく、拒否でない選択肢を 1 つ以上持つ承認だけを真にする。`composerApprovalView` は、ピルに載る承認から `ComposerApprovalView` を作り、載らない承認では `null` を返す。各選択肢には `role`（`primary` か `ghost`）と、並べ替える前の位置 `sourceIndex` を持たせる                                                                                                                                                                                                                                                          |
| `native-chat/prompts/NativeChatStructuredPromptCard.tsx` | `@upstream` の同名の部品を包み、承認が `composerApprovalView` で `null` にならないときだけピルを描く。それ以外（質問、ピルに載らない承認）は上流の部品に渡す。答えは上流と同じく `promptResponse.respond(prompt, { kind: 'option', optionId })` で送り、送信中は `promptResponse.holds(prompt)` でボタンを無効にする                                                                                                                                                                                                                                                                                                                                                                   |
| `native-chat/prompts/NativeChatComposerApprovalPill.tsx` | 入力欄のピルと同じ幅と角丸 `26px` で、縁と背景は `SecuritySurface` の `border-border` と `bg-card`（上流の承認カードと同じ）にし、影はつけない。端末に合わせるチャットの外観で端末とアプリの明暗が違っても、質問と補足の文字が読めるようにするためである。質問、コマンド、補足、選択肢のボタンを、`Button`（選択肢は `size="pill"`、取り消しの `×` は `size="icon-xs-round"`）で描く。選択肢の名前が長いときは折り返し（`h-auto min-h-7 py-1 whitespace-normal text-left`）、1 行の名前では `28px` のままにする。フォーカス（`useNativeChatPromptCardFocus` と `data-native-chat-prompt-card-focus-target`）、`Tab`、`Esc`、ドックの高さ合わせの属性は上流の承認カードと同じ扱いにする |

```ts
type ComposerApprovalNote = Readonly<{
  kind: 'description' | 'reason' | 'neededPath' | 'otherArguments'
  text: string
}>
type ComposerApprovalView = Readonly<{
  question: string
  command?: string
  notes: readonly ComposerApprovalNote[]
  options: readonly (ChatApproval['options'][number] &
    Readonly<{ role: 'primary' | 'ghost'; sourceIndex: number }>)[]
}>
```

- `question` は `ChatApproval.title` とする。`command` は、シェルのツールなら `readShellApprovalDetail` が読んだコマンド、それ以外なら `detail` の文字列とする。
- `notes` は、上流の承認カードが表示する説明、理由、アクセスが必要なパス（`approvalBlockedPathToShow`）、コマンド以外の引数を、ピルでも隠さないために持つ。
- `options` は表示の順に並べ替えた一覧で、拒否の選択肢、既定の答え以外の拒否でない選択肢、既定の答え（一覧で最初の拒否でない選択肢）の順とする。各選択肢の `role` は、既定の答えだけが `primary` で、ほかは `ghost` とする。`sourceIndex` は並べ替える前の位置で、ACP の `optionId` が重複してもボタンの React key（`${send}-${sourceIndex}`）が衝突しないようにする。上流の承認カードは先頭の選択肢を既定にする。ピルは既定の答えを最初の拒否でない選択肢にするため、先頭が許可である承認（Claude、Codex の標準の順、Pi）では上流と同じ答えになる。ACP のエージェントや Codex の `availableDecisions` が拒否を先頭に置く承認では、既定の答えが拒否から許可へ移ってしまう。そのため `approvalFitsComposerPill` は、先頭の選択肢が `declines` の承認をピルに載せず、上流のカードに渡す。

#### モデル名横の単色プロバイダ／モデルアイコン設計（`ModelProviderIcon.tsx`）

上流ソース調査で確認されたアイコン実装のギャップを解消し、モデル選択 UI と使用量メーターで統一された `currentColor` 単色グリフを提供する。

**一次コードで確認済みのギャップ**

- モデル選択のトリガー（[NativeChatSessionOptionPickerTrigger.tsx#L56-L62](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPickerTrigger.tsx#L56-L62)）は、`agentIcon` が `TuiAgent` のときだけ、モデル名の左にエージェントのアイコン（`AgentVariantIcon`、`14px`）を出す。これはハーネスのアイコンで、モデルのファミリーを表さない。ポップオーバーのモデルの行（`NativeChatModelCombobox.tsx` が使う [AgentPickerModelRow.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/agent/AgentPickerModelRow.tsx)）は `lucide-react` の `Check` だけを import し、モデルのアイコンを描かない。
- [ClaudeIcon](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/status-bar/accounts/provider-icons.tsx#L77-L99) は `fill="#D97757"` の固定色であり、タイポグラフィの `A\` マークは上流に存在しない。
- Gemini エージェントは上流で廃止され（[bot-retired-agents.ts#L4-L8](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/bots/bot-retired-agents.ts#L4-L8)、後継は `antigravity`）、`provider-icons.tsx` と [AgentIcon.tsx#L16-L96](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/agent/icons/AgentIcon.tsx#L16-L96) には Gemini 用のアイコンがない。Antigravity などで Gemini 系モデルを選んだときのモデルアイコンは、`ModelProviderIcon` 側で新たに用意する。
- `grok`, `cursor`, `antigravity`, `kimi`, `muse`, `zcode` は専用 SVG がなく [agent-favicon-assets.ts#L36-L70](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/agent/icons/agent-favicon-assets.ts#L36-L70) の PNG 画像で描画される（`currentColor` に追従しない）。
- 一方で [OpenAIIcon](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/status-bar/accounts/provider-icons.tsx#L4-L24)、[PiIcon](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/agent/icons/agent-icon-glyphs.tsx#L4-L28)、[OpenCodeIcon](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/agent/icons/agent-icon-glyphs.tsx#L138-L165) は既に `fill="currentColor"` の単色 SVG として実装されている。

**型・解決関数・コンポーネント契約（`overrides/renderer/src/components/icons/ModelProviderIcon.tsx`）**

`resolveModelVendorGlyph` はモデルファミリ接頭辞を最優先で判定し（例: `claude-*`・`anthropic/*` → `'anthropic'`、`gpt-*`・`o1*`・`o3*`・`o4*`・`codex-*` → `'openai'`、`gemini-*` → `'gemini'`、`grok-*` → `'xai'`、`deepseek-*` → `'deepseek'`、`kimi-*` → `'kimi'`、`minimax-*` → `'minimax'`、`glm-*`・`zai/*` → `'zcode'`）。`/` に加えて `:` と `@` を区切りとして扱い、Bedrock のリージョン接頭辞（`us.` など）は無視する。汎用または `provider-default` 選択時は `agent` 識別子へフォールバックする。`'anthropic'` は新規作成した単色タイポグラフィ **`A\`** SVG へ対応付ける。

```ts
import type { TuiAgent } from '@shared/agent-launch/catalog/tui-agent'
import type { ProviderRateLimits } from '@shared/agent-usage/rate-limits/rate-limit-types'

export type ModelVendorGlyphId =
  | 'anthropic'
  | 'openai'
  | 'gemini'
  | 'xai'
  | 'deepseek'
  | 'kimi'
  | 'minimax'
  | 'cursor'
  | 'opencode'
  | 'pi'
  | 'droid'
  | 'antigravity'
  | 'muse'
  | 'zcode'
  | 'generic'

export function resolveModelVendorGlyph(
  agent: TuiAgent | null | undefined,
  modelId?: string | null
): ModelVendorGlyphId

export function resolveUsageProviderGlyph(
  provider: ProviderRateLimits['provider']
): ModelVendorGlyphId

export type ProviderMonochromeIconProps = Readonly<{
  glyph: ModelVendorGlyphId
  size?: 12 | 14 | 16
  className?: string
}>

export function ProviderMonochromeIcon(props: ProviderMonochromeIconProps): React.JSX.Element
```

**適用箇所**

- ピルの中のモデルのチップ（`size={12}`）。`NativeChatSessionOptionPickerTrigger.tsx` が `agent` と `modelId` を受け取る。`NativeChatSessionOptionPickers.tsx` を差し替え、ハーネスの切り替えで選んだエージェントか、なければ `NativeChatComposerActions` から渡すチャットのエージェントを `agent` に、モデルの記述子の現在値を `modelId` に渡す。切り替え待ちのときは切り替え先のモデルだけを渡し、指定がなければ `modelId` を空にして `agent` で判別する。
- `NativeChatModelCombobox.tsx` のポップオーバー全行（`size={14}`）。`components/agent/AgentPickerModelRow.tsx` を差し替え、行の `value` をモデル識別子として `resolveModelVendorGlyph` に渡す。エージェントは `ModelPickerAgentContext` で供給する。今動いているエージェントの `NativeChatModelCombobox` には `NativeChatSessionOptionPickers` が `harnessSwitch.activeAgent`（ハーネスの切り替えがなければ `agent`）を供給する。ほかのエージェントのモデル行は、`AgentLaunchSetupPanel` の差し替えが `entry.agent` を供給する。どちらの供給もない呼び出し元では、識別子からモデルファミリを判別できない行は `generic` になる。
- `UsageMeterChip.tsx`（`size={14}`）および `UsageMeterPanel.tsx` の各プロバイダ行（`size={16}`）。使用量のプロバイダ識別子は `resolveUsageProviderGlyph` で解決し、`copilot` は `generic` とする。
- 解決の関数は React に依存しない `model-vendor-glyph.ts` に置き、`ModelProviderIcon.tsx` が再エクスポートする。`openai`・`pi`・`opencode` は上流の `currentColor` のアイコンを再利用し、ほかは `24px` の格子の自作の単色 SVG とする。`ProviderMonochromeIcon` は `data-model-vendor-glyph` を持つ `inline-flex` の枠で包み、内側の SVG を `size-full` にする（コマンドの行が SVG を `16px` に固定するため）。

### 3.4 会話末尾の送信待ちキューと一時停止状態

[NativeChatStructuredSession.tsx#L367-L377](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/NativeChatStructuredSession.tsx#L367-L377) ではキュー領域がコンポーザー直前に独立配置されているが、親の [NativeChatMessageList.tsx#L364-L427](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/NativeChatMessageList.tsx#L364-L427) に `renderQueueTail` を追加し、`NativeChatWaitingTranscriptItems` 直後の同一 `NativeChatTranscriptColumn` 末尾へ統合する（子履歴ビューには渡さない）。

- **同一スクロール列と末尾追従**: `NativeChatQueuedMessageList.tsx`（[NativeChatQueuedMessageList.tsx#L185-L280](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/queue/NativeChatQueuedMessageList.tsx#L185-L280)）の内側スクロールと折りたたみ・高さ上限を外し、通常メッセージと同幅の行として描画する。会話列（[NativeChatMessageList.tsx#L401-L420](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/NativeChatMessageList.tsx#L401-L420)）の `contentRef` の高さ変化は `use-native-chat-transcript-resize.ts` が監視しているため、キュー行を同じ列の中に置いて高さ変化をこの監視に含め、末尾追従中の読者だけを末尾へ保ち、過去行を閲覧中の読者にはアンカーを維持する（[use-native-chat-transcript-window.ts#L207-L253](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/viewport/virtualization/use-native-chat-transcript-window.ts#L207-L253)）。
- **行操作と重複防止**: 各カードのキーに `messageId` を用い、実送信の `submission.queuedMessageId`（[structured-agent-session-queued-cards.ts#L112-L180](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/agent-session/view/structured-agent-session-queued-cards.ts#L112-L180)）が見えた描画更新で待機行から通常行へ切り替える。hover・行内フォーカス時に `Steer` / `編集` / `取消` を表示し、コンテキストメニューからも操作できる。
- **一時停止状態と再開導線**: [queued-message-pause.ts#L12-L21](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/native-chat/agent-session-journal/queued-messages/queued-message-pause.ts#L12-L21) が導出する停止理由（`stopped`, `failed`, `cleared`, `restarted`）および配信上限到達を観測した際は、末尾キューヘッダに **`送信待ちを一時停止中 · <理由>`** を表示し、「再開（`onResume`）」および「すべて削除（`onClearAll`）」導線を提供する。上流のキューヘッダ（[NativeChatQueueHeader.tsx#L13-L147](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/queue/NativeChatQueueHeader.tsx#L13-L147)）は `Paused` / `Queued` の表示と `Clear all`・`Resume` ボタンを持つが、停止理由は表示しないため、理由の表示を追加する。

```ts
export type QueueTailRender = (input: { readerAtEnd: boolean }) => React.ReactNode

export type QueueTailProps = Pick<
  React.ComponentProps<typeof NativeChatQueuedMessageList>,
  | 'controller'
  | 'chatWorktreeId'
  | 'agentName'
  | 'statedFailures'
  | 'steerHeld'
  | 'focusComposer'
  | 'editAttachTo'
>
```

### 3.5 親チャットの右ドック

チャット画面では `AppWorkspaceShell` の右カードを選択中のチャットのドックとして使う。`RightSidebar` の既存タブを並べ、同じ行の右端に `Terminal`、`Diff`、`Subagent` のタブをこの順に置く。ドック独自のタブは `ThreadDockTabs.tsx` が上流の `ActivityBarButton` で描き、上流のタブ行の `closeButton` の位置（`right-sidebar-top-activity-bar.tsx` の `dockTabs`）に入れる。本体の切り替えとドック内の Esc の扱いも `ThreadDockTabs.tsx` が受け持つ。エクスプローラーやソース管理などのパネルは上流の `RightSidebarPanelContent` が描く。`RightSidebar.tsx` はドック用に、タブ行を常に上に置く、`Subagent` 表示中は上流のタブを選択中にしない、配置に合わせた幅の上下限、間隔の中のハンドル、Esc の扱いを加えたコピーとして上書きする。ワークスペース画面では既存の右サイドバーを使う。ヘッダの右トグルと `sidebar.right.toggle` は、表示中の画面の右カードを開閉する。

- **チャットごとの状態**: `thread-dock-store.ts` は、チャット下書きにも発行される `chatPaneKey(sessionId)` をキーとして、開閉、幅、アクティブタブ、上流のタブとエクスプローラーの表示、選択中のサブエージェント ID、選択中の差分ファイル（ワークツリー ID、パス、ステージング区分）、選択中の端末（ワークスペース ID と端末タブ ID）を `localStorage` に保存する。保存値の読み込みは `thread-dock-parse.ts` が受け持つ。新しいチャットは閉じた状態で、最後に調整した幅または `400px` を使う。最後のタブを閉じると、そのチャットの記録を削除する。
- **上流タブとの連携**: `useThreadDockFrameSync` が、表示中のチャットの開閉、幅、上流タブを既存の右サイドバーの状態に反映する。上流のタブ選択や検索コマンドにより別のパネルを指定すると、ドックはそのパネルを表示する。ワークスペース画面の開閉、幅、タブは別に復元する。上流は右サイドバーの状態をそのまま UI 設定へ保存するため、チャット画面で終了すると保存値はチャットのドックの状態になる。起動時の UI 設定の読み込み（`persistedUIReady` が true になる更新）では、読み込んだ値をワークスペース画面の状態として記録せず、表示中の画面の状態を適用し直す。
- **配置**: `ThreadWorkspaceRow` が会話とドックに使える幅を測る。ウィンドウ幅 `1080px` 以上で、会話 `480px`、ドック `320px`、間隔 `12px` を確保できるときに分割する。それ以外は会話の右端に非モーダルで重ねる。ドックのリサイズハンドルは、角丸でクリップする要素の外側、間隔 `12px` の中に置き、休止中の線を `shell-frame.css` で隠す。重ねるときは右カードに `FLOATING_SURFACE_CLASS` を付け、会話カードを `isolate` にして会話内の重なり順をドックの下に収める。
- **子詳細**: チャット画面では `openNativeChatSubagent` が `Subagent` タブを開く。未選択時は一覧を表示する。`NativeChatSubagentTranscripts` は親リストを描き続け、子リストを `NativeChatSubagentSheet` からドックへポータル描画する。親の入力欄と承認・回答カードは元の位置にあり、子を開いている間も操作できる。`Back` とドック内の Esc は起動元のサブエージェントへ戻り、一覧で Esc を押すとドックを閉じ、ドックを開いたときにフォーカスがあった要素（`noteThreadDockOpener` が記録する）へフォーカスを戻す。ヘッダのサブエージェント開閉ボタンは、`Subagent` タブを表示中ならドックを閉じ、それ以外ならドックを `Subagent` タブで開く。コンテキストをクリアすると一覧に戻る。ワークスペース画面のチャットと端末内のチャットでは上流のシートを使う。

- **差分**: `use-thread-diff-source.ts` が、アクティブなワークツリーの `gitStatusByWorktree` を上流のソース管理と同じ関数（`groupSourceControlEntries`、`buildSourceControlDisplaySections`）で区分する。フォルダーワークスペース（`activeWorkspaceKey` が `folder:`）では、上流のフォルダー用ソース管理と同じ `getAttachedWorktreesForFolderWorkspace` で紐づく Git ワークツリーを集め、ワークツリーごとに見出しを付けて並べる。リポジトリが Git でない場合と、紐づく Git ワークツリーがないフォルダーワークスペースでは利用不可とする。上流の監視がそのワークツリーを読んでいない間は、タブ自身が所有者付きの状態監視とファイル監視を登録する。`ThreadDiffPreview.tsx` は遅延読み込みし、表示中のファイル自身の状態が変わったときだけ `getRuntimeGitDiff` で差分を読み直す。選択中のファイルがステージ済みと未ステージの間を移動したときは選択を移し、状態から消えたときは選択を破棄する（`thread-diff-selection.ts`）。接続先はステータスのポーリングと同じ `resolveWorktreeGitCopyNow` で決めるため、ローカル、SSH、リモートランタイムの経路を共有する。表示は上流の `DiffViewer` をインライン、読み取り専用で使い、`diff-editor-word-wrap-options.ts` の上書きでドック内だけ長い行を折り返す。画像は `ImageDiffViewer`、大きすぎる差分は `DiffTooLargeNotice` を使う。Monaco のモデルはチャットごとの所有キーで作り、ファイルを切り替えたときとプレビューを閉じたときに未接続のモデルを破棄する。`open-uncommitted-entry.ts` の上書きは、中央が同じワークツリーのチャットを表示している間、競合以外の行の選択をドックへ送る。競合、新規の Markdown（上流が編集で開く分岐）、分割を指定した操作は上流の関数に渡す。差分ヘッダの「エディターで開く」と競合の行は上流の関数を直接呼ぶ。

- **端末**: `ThreadTerminalPanel.tsx` が、アクティブなワークスペース（フォルダーワークスペースを含む）の `tabsByWorktree` の端末タブを一覧にする。チャット表示の端末タブ（`viewMode: 'chat'`）は除く。行を選ぶと、`thread-terminal-portal.ts` がドック内の要素を、上流の Activity 画面と同じ `setActivityTerminalPortals` で端末の配置先として登録する。上流の `TerminalLegacyTerminalPanes` と `TerminalOverlaySlot` は配置先へ `TerminalPane` をポータルで描くため、配置先の有無で React の位置が変わり、移すたびに xterm を作り直して全画面のプログラムの画面（代替スクリーン）と選択を失う。そこで両ファイルを上書きし、`TerminalPane` を常に `RelocatableTerminalMount` が作る 1 つの DOM 要素へポータルで描く。`RelocatableTerminalMount` は、配置先があればその要素を配置先へ、なければ元の位置へ付け替えるだけなので、ワークスペース画面とドックの間、チャットの切り替え、ドックの開閉、ページの切り替えのどれでも同じ xterm を使い続ける。PTY、出力、代替スクリーン、カーソル、選択はそのまま残る（幅が変わると xterm が選択を解除する）。Activity 画面の端末にも同じ付け替えが適用される。タブグループのない旧形式の配置（`TerminalLegacyTerminalPanes`）では、表示していないタブの元の位置の要素に `pointer-events-none` を付け、表示中の端末へのクリックと選択を妨げないようにする。付け替える要素には上流の `data-terminal-overlay-tab-id` を付け、上流のペイン上端の警告表示がペインの見出しの層を見つけられるようにする。配置先にある間は `RetainedPaneHost` のグループのフォーカス処理を渡さない。表示する葉は上流の `resolveTerminalLayoutActiveLeafId`（PTY のつながった葉を優先する）で決め、分割された端末ではその葉だけを表示する。一覧はワークスペースの端末タブごとの表示葉だけを購読し、ほかの端末の配置の更新では描き直さない。上流は配置先を Activity 画面の表示中にしか読まないため、`use-terminal-workspace-store-bindings.ts` の上書きが、ドックが配置先を登録している間も読むようにする。配置先は表示中の更新では消さず、端末の表示を外したときだけ消す。チャットを切り替えたときとドックを閉じたときは配置先を消し、端末は元のワークスペースの位置に戻る。PTY は終了しない。ドックの端末は、一覧で選んだときか端末内にフォーカスが入ったときだけアクティブにし、チャットを切り替えても親の入力欄からフォーカスを移さない。`TerminalPane` は React ではワークスペース側の子なので、フォーカスの検知には配置先の要素のネイティブの `focusin` を使う。一覧で選んだときは、xterm の入力要素が配置先に入った時点でフォーカスを移す。ペイン上端の操作ボタン（分割、閉じる）はドックでは `shell-frame.css` で隠す。端末内の Esc は端末に渡し、戻るボタンの Esc は一覧に戻る。選択中の端末タブが閉じられたときは、`thread-terminal-selection.ts` が記録から選択を消す。閉じたことは、上流の `closeTab` が呼ぶ `sweepRetiredTerminalTabState` の上書きが `closed-terminal-tab-events.ts` で知らせる。`tabsByWorktree` から一時的に消えただけのタブ（リモートランタイムの再接続中など）では選択を消さない。「新しいターミナル」は上流の `openNewTerminalTabInWorkspace` と同じ振り分け（リモートランタイムは `createWebRuntimeSessionTerminal`、それ以外は `createTab`）で、`activate: false` を付けて端末タブを作ってドックに表示する。上流の関数は常にタブを選んでフォーカスし、振り分けだけを取り出した関数がないため、振り分けは `thread-terminal-source.ts` に写している。中央はチャット画面のままにする。

画面外の実行中サブエージェントを開く浮動チップは後続の単位で扱う。

### 3.6 表示の切り替え、範囲、整理した表示、表示オプション、チャットの行

アクティビティ表示（§3.2）と整理した表示（[ui-spec.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/ui-spec.md) §3.6）は、同じチャットの行の配列から作る。行の配列を作る処理は 1 つだけとし、アクティビティ表示は区分に、整理した表示はグループにまとめる。2 つの表示が別々に行を作ると、状態の判定や表示する項目が食い違うためである。チャットの行の形（ui-spec §3.10）も 2 つの表示で同じにする。

コード（`overrides/renderer/src/components/sidebar-chats/`）は、行の配列を `use-sidebar-chat-rows.ts` の `useSidebarChatRowsModel` で 1 つだけ作る。このフックは `AppWorkspaceShell.tsx` に置いた `SidebarChatRowsProvider`（`sidebar-chat-rows-context.tsx`）だけが呼び、サイドバーとヘッダのパンくずは `useSidebarChatRows` で同じ配列を読む。`SidebarChatList.tsx` は `view` の値（`'activity'` か `'organized'`）に応じて `planSidebarList` で区分かグループの木を作り、2 つの表示とも `SidebarChatRow.tsx` の行の部品で描く。表示の切り替えは、`SidebarHeader.tsx`（`components/sidebar/chrome/` の差し替え）の絞り込みの行にあるボタン（`aria-pressed`）で行う。

ピン留めは削除した。子セッション（サブエージェント）は子の行を出さず、実行中の子セッションの件数だけを行に出す（`SubagentCount`）。`ChildrenChip` は削除し、`children` は件数を数えるためだけに残した。行のホバー中の操作は「完了にする」（完了の行では「受信箱に戻す」）だけである。

以下は設計時の型である。実装では、`SidebarProjectKey` にフォルダーワークスペースの種類（`kind: 'folder'`）を加えた。

```ts
export type SidebarChatView = 'activity' | 'organized'

export type SidebarProjectKey = Readonly<{
  hostId: ExecutionHostId
  repoId: Repo['id']
}>

export type SidebarChatRowPlace = Readonly<{
  projectName: string | null
  hostName: string | null
  branch: string | null
  folderPath: string | null
}>

export type SidebarChatRowPullRequest = Readonly<{
  number: number
  state: 'open' | 'merged' | 'closed' | 'draft'
}>

export type SidebarChatRow = Readonly<{
  key: string
  address: StructuredThreadAddress
  title: string
  state: ThreadInboxState
  lastActivityAt: number
  project: SidebarProjectKey | null
  agent: AgentType | null
  runningSubagentCount: number
  place: SidebarChatRowPlace
  pullRequest: SidebarChatRowPullRequest | null
  worktreeLabel: string | null
  reply: string | null
  children: readonly SidebarChatChild[]
}>

export type SidebarChatGroup = Readonly<{
  id: string
  kind: 'project' | 'worktree' | 'status' | 'pr' | 'all'
  label: string
  rows: readonly SidebarChatRow[]
  children: readonly SidebarChatGroup[]
  collapsedState: Exclude<ThreadInboxState, { kind: 'idle' }> | null
}>

export function buildSidebarChatRows(
  sources: readonly SidebarChatRowSource[],
  openRowKey: string | null
): readonly SidebarChatRow[]

export function groupSidebarChatRows(input: {
  rows: readonly SidebarChatRow[]
  groupBy: WorkspaceGroupBy
  splitByWorktree: boolean
  projects: readonly SidebarProject[]
  projectOrder: ProjectOrderBy
}): readonly SidebarChatGroup[]
```

`SidebarProjectKey`、`SidebarProject`、`SidebarChatChild`、`buildSidebarChatRows`、`SidebarChatRowSource` は現在の `sidebar-chat-rows.ts` にある。`SidebarChatView` は現在 `'inbox' | 'projects'` で、`'activity' | 'organized'` に変える。現在の `SidebarChatRow` は、`project` の後ろに `agent`（`AgentType | null`）、`branch`、`worktreeLabel`、`reply`、`children` を持つ。`runningSubagentCount`、`place`、`pullRequest` は新しく足す項目で、`branch` は `place.branch` へ移す。`SidebarChatRowSource` も同じように変える。`worktreeLabel` と `reply` はホバーカード（10.）だけが使う。`children` は §5 で子の行の扱いが決まるまで残し、`runningSubagentCount` は `children` のうち実行中のものから数える。`groupSidebarChatRows` と `SidebarChatGroup` は新規で `sidebar-chat-projections.ts` に置き、現在 `sidebar-chat-rows.ts` にある `groupRowsByProject`、`SidebarProjectGroup`、`SidebarProjectGroups`、`UNASSIGNED_PROJECT_ID` を置き換える。`WorkspaceGroupBy` は [workspace-view-options.ts#L10](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/workspace-view/workspace-view-options.ts#L10)、`ProjectOrderBy` は `@shared/ui-chrome/ui-chrome-types` の上流の型である。

1. **行の作成**: `buildSidebarChatRows` は §3.2 の入力から行を作る。現在の `use-sidebar-chat-rows.ts` の `toRowSources` は、チャットの一覧を統合タブ目録の構造化セッションのタブ（`getStructuredAgentSessionTabs`）とし、状態・未読・最新活動時刻を Activity のスレッド（`useAllAgentPaneThreads({ inbox: true })`）から `structuredTabPaneKey(tab)` で引く。子セッションは `classifyChildAgents` で親の行から外し、親の行の `children` に入れる。エージェントはスレッドの `agentType`（なければタブの `agentSessionAgent`）、ブランチはワークツリーの `branch`、`worktreeLabel` はワークツリーの表示名（メインのワークツリーでは「プロジェクト名 (main)」）、`reply` はスレッドの `responsePreview` から読む。この処理に、場所（プロジェクト名、リモートホスト名、フォルダーのパス）と PR の番号と状態を読む処理を足す。これらの値と、ホバーカードに足す値を上流のどこから読むかは §5 の未確認事項とする。
2. **プロジェクトの単位**: `project` は、行のワークスペースが属するリポジトリとそのホストの組とする（現在の `projectOf` と同じ）。ui-spec §3.6 は Git で管理していないフォルダーワークスペースも 1 つのプロジェクトとして扱う。上流のフォルダーワークスペースは `kind: 'folder'` の `Repo`（`@shared/repository/repo-kind` の `isFolderRepo`）で、そのワークスペースの ID は `<リポジトリ ID>::<パス>` の形である（`@shared/worktree/id` の `composeWorktreeId`）。現在の `resolveRepo` はこの ID の先頭のリポジトリ ID（`getRepoIdFromWorktreeId`）で `repos` を引くため、フォルダーワークスペースの行もその `Repo` に解決されるとコードからは読める（実機では未確認）。リポジトリを解決できない行は `project: null` になり、プロジェクト別表示の末尾の「Other」のグループ（`UnassignedProjectRow`）に入る。ui-spec の整理した表示には「その他」のグループがないため、この行の置き場所は §5 の未確認事項とする。
3. **表示の切り替え**: 絞り込みの行の右端に、受信箱のアイコン（lucide の `Inbox`）の `sm` のアイコンボタンを置き、アクティビティ表示の間は `aria-pressed="true"` と `bg-surface-selected` にする。選んだ表示は現在と同じ `localStorage` の `orca.overrides.sidebarChats.view` に保存する。保存値の解釈は `'inbox'` を `'activity'`、`'projects'` を `'organized'` として読み替え、初期値を `'activity'` にする（現在の `useSidebarChatView` の初期値は `'projects'`）。上流の `sidebarBody`（[ui-slice-contract-preferences.ts#L37](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/store/slices/ui/ui-slice-contract-preferences.ts#L37)）は保存されず、ワークスペースの表示（[worktree-activation.ts#L134](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/lib/workspace/activation/worktree-activation.ts#L134)）でも書き換わるため、`SidebarChatView` は `sidebarBody` に対応させない。
4. **範囲のドロップダウン**: `SidebarScopeDropdown.tsx`（新規）とする。選んだプロジェクトとホストは、上流のワークスペースの絞り込みと同じ `filterRepoIds` と `visibleWorkspaceHostIds` に保存する（対応は [workspace-row-filters.ts#L22-L32](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/workspace-view/workspace-row-filters.ts#L22-L32) の `WORKSPACE_ROW_FILTER_UI_FIELDS`）。ポップオーバーは幅 `232px` で、開くとプロジェクトの検索欄にフォーカスする。リモートホストがあるときだけ `ホスト` の見出しとチェック項目を出す。プロジェクトを 1 つに絞り込んでいる間は、行の 2 行目からプロジェクト名を省く（8.）。
5. **表示オプション**: `SidebarViewOptionsMenu.tsx`（新規）とし、「…」の `sm` のアイコンボタンで幅 `232px` のメニューを開く。各項目の保存先は次の表のとおりとする。`並べ替え` と `プロジェクトの順` の項目を選んだときだけメニューを閉じる。

   | ui-spec のグループ | 保存先                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
   | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | 整理               | 上流の `groupBy`（`repo`、`workspace-status`、`pr-status`、`none`。[workspace-view-options.ts#L19-L24](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/workspace-view/workspace-view-options.ts#L19-L24)）。`ワークツリーで分ける` は上流に対応する値がないため、`localStorage` の `orca.overrides.sidebarChats.splitByWorktree`（新規）に保存する。アクティビティ表示の間は無効にする                                                                                                 |
   | 期間の区分         | §3.2 の `orca.overrides.sidebarChats.periods`。アクティビティ表示の間だけ有効にする                                                                                                                                                                                                                                                                                                                                                                                                               |
   | 並べ替え           | 上流の `sortBy` の `recent`・`name`・`manual`（[#L26-L40](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/workspace-view/workspace-view-options.ts#L26-L40)）と、`groupBy` が `repo` のときだけ出す `projectOrderBy` の `manual`・`recent`（[#L42-L45](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/workspace-view/workspace-view-options.ts#L42-L45)）                                                                                                                  |
   | 表示               | ui-spec は上流の `VIEW_OPTIONS` を対応先に挙げるが、上流の `WORKSPACE_VIEW_OPTIONS` はメニューの項目の一覧であり、行に出す項目は `worktreeCardProperties` が持つ（候補の値は `WORKSPACE_CARD_DISPLAY_CHOICES` の `branch`・`inline-agents`・`host` と `WORKSPACE_CARD_PROPERTY_CHOICES` の `pr`）。対応先は §5 の未確認事項とする                                                                                                                                                                 |
   | その他             | `隠すワークスペース` は `WorkspaceRowFilters` の各項目（[workspace-row-filters.ts#L11-L19](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/workspace-view/workspace-row-filters.ts#L11-L19)）に保存し、行の絞り込みは上流の `filterWorkspaceRows` で行う。`ボットで作成` に対応する項目は上流にない（§5）。`コンパクト` は上流の設定 `compactWorktreeCards`（[#L47-L51](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/workspace-view/workspace-view-options.ts#L47-L51)） |

   1 種類以上を隠している間は、絞り込みの行の下に隠している種類を示す 1 行と `すべて表示` を出す。隠している種類は上流の `activeWorkspaceRowFilterKeys` で求める。

6. **グループの作り方**: `groupSidebarChatRows` は副作用を持たない関数とし、完了の行（§3.2）を除いた行をグループにまとめる。整理した表示は、グループの後ろに §3.2 と同じ `完了` の区分を置く。
   - `repo`: プロジェクトの順は、`projectOrder` が `manual` なら現在の `useSidebarProjects` の並び（上流の `repos` の順から非表示のプロジェクトを除いたもの）、`recent` なら最新活動日時の新しい順とする。`splitByWorktree` がオンのときは、プロジェクトの下に `address.workspaceId` ごとの `worktree` のグループを作る。フォルダーワークスペースだけのプロジェクトは分けない。
   - `workspace-status`: ワークスペースのステータス（Todo、In progress、In review、Done）ごとにまとめる。
   - `pr-status`: 行の `pullRequest.state` ごとにまとめる。
   - `none`: `チャット` の見出しの `all` のグループ 1 つにする。
   - グループの中の行は `sortBy` の順に並べる。行が 0 件のグループは返さない。現在の `groupRowsByProject` はチャットのないリポジトリも空の `rows` で返すため、この点を変える。
   - `collapsedState` は、グループの中の行が持つ状態のうち §3.2 の優先順位で最も高いものとする。閉じたグループでは、この状態の色の `8px` の点をアイコンの右上に重ねる。現在の `SidebarProjectGroup` は状態を持たず、実行中の行があるかどうか（`running`）だけを持ち、`SidebarProjectRow.tsx` はそのとき開閉にかかわらずアイコンの位置に点字のスピナーを出す。
7. **件数の上限と開閉**: 1 つのグループの表示は、現在の `pageProjectRows` と `SIDEBAR_PROJECT_THREAD_PAGE_SIZE = 5` を使う。現在の `pageProjectRows` は上限を超えても開いているチャットの行だけを残し、「Show more」で 5 件ずつ増やし、「Show less」で戻す（ページ数は保存しない）。ui-spec に合わせ、状態を持つ行も残し、`さらに N 件を表示` で全件を表示する。グループの開閉は現在の `useSidebarProjectCollapse`（`orca.overrides.sidebarChats.collapsed`）で保存し、キーを `SidebarChatGroup['id']` にする。開閉では、現在の `ExpandRegion`（`sidebar-mock.css` の `.pexpand`、`grid-template-rows` と `opacity` を `0.15s` の `ease-out` で変える）を ui-spec §1.5 の開閉のモーション（`200ms`、`cubic-bezier(0.25, 1, 0.5, 1)`）にする。
8. **チャットの行**: 現在の `SidebarChatRow.tsx` を ui-spec §3.10 の 2 行の行に書き換え、アクティビティ表示もこの部品を使う。`SidebarActivityRow.tsx` は削除する。行の下に出している最新の返信は、ホバーカード（10.）だけに出す。2 行目に何を出すかは、行と表示の文脈から決める副作用のない関数 `sidebarChatRowLines`（`sidebar-chat-row-lines.ts`）で決める。文脈は、範囲を 1 つのプロジェクトに絞り込んでいるか、`groupBy`、ワークツリーの見出しの下か、`表示` で外した項目、`コンパクト` の 5 つとする。2 行目に何も残らない行と、`コンパクト` がオンのときは `md`（32px）の 1 行の行にする。行の色はホバー中 `bg-surface-hover`、押下中 `bg-surface-pressed`、中央で開いている行 `bg-surface-selected` とする。はみ出す文字は省略記号を使わず、はみ出したときだけ右端 `24px` を `mask-image` でフェードさせる。
9. **数字キーでの移動**: 現在ある。上流の `workspace.selectByIndex`（既定 `Mod+1`、1〜9 のどれでも発火する。[definitions-core-1.ts#L147-L166](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/keybindings/definitions-core-1.ts#L147-L166)）は、`workspace-shortcut-ipc-bridge.ts` が `window.api.ui.onJumpToWorktreeIndex` で受け取る（[workspace-shortcut-ipc-bridge.ts#L80](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/hooks/app-commands/workspace-shortcut-ipc-bridge.ts#L80)）。差し替えたこのファイルは、チャット画面（`activeView === 'terminal'`）で `visible-chat-order.ts` の `openVisibleChatAt(index)` を呼び、ワークスペースではなく一覧の上から N 番目のチャットを開く。一覧の並びは `SidebarChatList.tsx` が `visibleChatOrder` で作って `publishVisibleChatOrder` で渡し、開いている子の行も 1 つと数える。`Ctrl` を押している間に行の右端へ `Ctrl+1`〜`Ctrl+9`（`JumpBadge`）を出す表示は、`use-ctrl-held.ts` が `window` の `keydown`・`keyup`・`blur` を見て切り替える。Phase 2 では、並びを新しい区分とグループの順に合わせる。
10. **ホバーカード**: 現在ある `SidebarChatHoverCard.tsx` を使う。現在のカードは `components/ui/hover-card.tsx` ではなく、`document.body` へのポータルで、行の `data-hc` の要素に `mouseover` かフォーカスが入るとすぐに出る。幅は `248px`、`pointer-events: none` で、タイトル、相対時刻、状態、プロジェクト、ブランチ、ワークツリー、サブエージェントの件数を出す。ui-spec §3.10 に合わせ、表示まで `350ms` 待つようにし、幅を `284px` にし、最新の返信と、ui-spec が挙げる残りの項目を足す。
11. **部品の構成と差し込み位置**: 一覧は、現在と同じく上流の `WorktreeList`（[index.tsx#L278-L287](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/index.tsx#L278-L287)）の位置に、差し替えた `worktree-list/listing/WorktreeList.tsx` から `SidebarChatList` を描く。差し替えた `chrome/SidebarHeader.tsx` は、現在の見出しの行（「Activity」か「By project」の文字、検索のアイコンボタン、ベルのボタン）を外し、上段の 2 行（§2.3）の下に ui-spec §3.1 の絞り込みの行（範囲のドロップダウン、表示の切り替え、表示オプション）を置く。全グループを開閉するキーの操作（`useCollapseAllShortcut`）は ui-spec に定めがないため残し、`SidebarChatList.tsx` で表示中の最上位のグループの ID に当てる。`SidebarChatList.tsx` は 2 つの表示を `planSidebarList` の 1 つの木として `SidebarListNodes.tsx` で描く。グループの見出しは `SidebarGroupHeader.tsx` が描き、右クリックメニュー（`ProjectMenuLeadingItems`、`ProjectMenuTrailingItems`）、キーボードでのメニュー位置（`menuPointFor`）、`+` の処理（`openProjectNewChat`）を残す。見出しは `md`（32px）とし、左の `30px` の枠に `18px` のアイコンを置き、木の線（`--tree-line`）をアイコンの中心から下ろす。行と見出しの高さは `CONTROL_HEIGHT`（§2.2）を使い、色は 8. の行の色と `FOCUS_RING_CLASS` にする。`sidebar-mock.css` は削除した（§2.1）。`index.tsx` は差し替えない。

### 3.7 プロジェクトの編集（名前とアイコン）

この節の内容は現在の `overrides/` にある（`components/project-edit/`、`components/project-menu/project-menu-items.tsx`、`components/repo/repo-icon.tsx`、`components/sidebar/worktree-list/rows/RepoHeaderProjectActionsMenuContent.tsx`、`components/sidebar/SidebarModalHost.tsx`）。Phase 2 では、§2.2 の部品の書き直しに合わせて見た目だけを ui-spec §3.7 に合わせる。

上流の `Repo` はすでに `displayName`、`repoIcon`、`badgeColor` を持つ（[repo-types.ts#L44-L49](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/repository/repo-types.ts#L44-L49)）。保存は上流の `updateRepo`（[repo-update.ts#L113-L160](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/store/repos/repo-update.ts#L113-L160)）を使い、ローカルのリポジトリは `window.api.repos.update`、リモートホストのリポジトリは `repo.update` の RPC で保存する。保存形式は変えず、新しい永続データは作らない。

Synara の `ProjectAppearance`（[projectAppearance.ts#L400-L402](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/lib/projectAppearance.ts#L400-L402)）と上流の値は次のように対応させる。

| Synara の値                     | 上流の値                                                          |
| ------------------------------- | ----------------------------------------------------------------- |
| `{ kind: 'icon', icon, color }` | `repoIcon: { type: 'lucide', name }` と `badgeColor`              |
| `{ kind: 'icon', color: null }` | `badgeColor: '#737373'`（`REPO_COLORS` の先頭、無彩色）           |
| `{ kind: 'emoji', emoji }`      | `repoIcon: { type: 'emoji', emoji }`（`badgeColor` は変更しない） |
| ローカル名の空欄                | `displayName` をフォルダー名（`path` の末尾の名前）に戻す         |

```ts
export type ProjectBadgeColor = (typeof REPO_COLORS)[number]

export type ProjectEditIcon =
  | Extract<RepoIcon, { type: 'lucide' } | { type: 'emoji' }>
  | Readonly<{ type: 'keep' }>

export type ProjectEditDraft = Readonly<{
  displayName: string
  icon: ProjectEditIcon
  badgeColor: ProjectBadgeColor
}>

export function draftFromRepo(repo: Repo): ProjectEditDraft

export function toRepoUpdate(repo: Repo, draft: ProjectEditDraft): RepoUpdate
```

上の型と関数は `project-edit/project-edit-draft.ts` にある。

1. **画像と頭文字のアイコン**: 上流で設定した `image` と `letters` のアイコンは、ダイアログでは `{ type: 'keep' }` として保持し、保存しても変更しない。
2. **アイコンの候補**: 上流の [repo-icon.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/repo/repo-icon.tsx#L33-L134) を `overrides/` で同名に差し替え、`getRepoLucideIconOptions` の候補を Synara の 48 種に対応する lucide アイコンへ広げる。上流の 20 種の `name` はすべて残す。`getRepoLucideIcon` は候補にない名前をフォルダーとして描くため、候補を広げないと新しいアイコンが表示されない。各候補には Synara と同じ検索用キーワードを持たせる。
3. **絵文字の候補**: Synara の [projectEmoji.ts](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/lib/projectEmoji.ts) を `overrides/renderer/src/components/project-edit/project-emoji-options.ts` に移す。Synara は MIT ライセンスのため、ファイルの著作権表示を保持する。
4. **部品の構成**: `overrides/renderer/src/components/project-edit/` に `EditProjectDialog.tsx`、`ProjectAppearancePicker.tsx`、`project-edit-draft.ts`（`toRepoUpdate` と検索の一致判定）、`project-edit-request.ts`（開くプロジェクトを持つ小さなストア）を置く。ダイアログは `components/ui` の `Dialog`、`Popover`、`Input`、`Button` を使う。格子の矢印キー操作は Synara の [radioGridKeyboard.ts](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/lib/radioGridKeyboard.ts) と同じ動作を `project-edit/radio-grid-keyboard.ts` に置く。ダイアログは、差し替えた `SidebarModalHost.tsx` が `useRequestedProjectEdit()` の値があるときに描く。
5. **メニューへの追加**: 上流の [RepoHeaderProjectActionsMenuContent.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/worktree-list/rows/RepoHeaderProjectActionsMenuContent.tsx#L89-L98) を同名で差し替え、「Change Project Icon」の項目を「プロジェクトを編集…」に置き換える。§3.6 のプロジェクトの見出し（`SidebarProjectRow.tsx`）も、`overrides/renderer/src/components/project-menu/project-menu-items.tsx` の同じメニュー内容を使う。「プロジェクトを編集…」の項目は `openProjectEdit(repo)` を呼ぶ。

### 3.8 サイドバーの幅

上流の `components/sidebar/index.tsx` は、`useSidebarResize`（`@/hooks/useSidebarResize`）でサイドバーの幅を変え、範囲をモジュール内の定数 `MIN_WIDTH = 220` と `MAX_WIDTH = 500` で決めている（[index.tsx#L63-L64](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/index.tsx#L63-L64)、[#L190-L198](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/index.tsx#L190-L198)）。つかむ要素は `onMouseDown` だけを持つ `div` である（[#L364-L380](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/index.tsx#L364-L380)）。幅は上流の `sidebarWidth`（[persisted-ui-state-types.ts#L51](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/orca-profiles/persisted-ui-state-types.ts#L51)）に保存される。

ui-spec §3.8 のとおり、`index.tsx` は差し替えない。差し替えると、上流が `index.tsx` を変えるたびに `sync-upstream.mjs` の変更検知に掛かり、手作業で追従する必要が生じるためである。幅の範囲、既定値（[ui-slice-agent-actions.ts#L66](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/store/slices/ui/ui-slice-agent-actions.ts#L66) の `280`）、つかむ要素、保存は上流のまま使う。

- **線の色**: 上流の線は、つかむ要素（`data-sidebar-resize-handle`、`peer` クラス）の隣の要素で、`peer-hover:bg-ring/50` と `peer-active:bg-ring` で色を付けている（[index.tsx#L79-L85](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/index.tsx#L79-L85)）。`overrides/renderer/src/assets/main.css` に、`[data-sidebar-resize-handle]:hover + div` と `[data-sidebar-resize-handle]:active + div` の背景を `#ffffff2e` にする規則を加える。ドラッグ中は、線の要素に `bg-ring`、つかむ要素に `bg-ring/10` が `isResizing` で付く（[index.tsx#L364-L380](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/index.tsx#L364-L380)）。ドラッグ中の色もこの規則で上書きできるかは、ui-spec の未確認事項と同じく §5 で実機で確かめる。現在の `overrides/` の CSS には、この規則はまだない。
- **採用しない操作**: ダブルクリックでの復帰とキーボードでの幅の変更は、上流のつかむ要素が `onMouseDown` しか持たないため実装しない。

### 3.9 コマンドパレット

`検索` の行と `worktree.palette` は、モーダル `'worktree-palette'` を開く。既定の割り当ては `Mod+K` だが、検索の割り当てを導入する前からあるプロファイルでは `getLegacySearchBindings`（[definitions.ts#L57-L62](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/keybindings/definitions.ts#L57-L62)）により、macOS で `Mod+J`、Windows と Linux で `Mod+Shift+J` になる。上流ではこのモーダルが `WorktreeJumpPalette`（`components/worktree-jump/WorktreeJumpPalette.tsx`）を描き（[AppRootSurfaces.tsx#L254-L259](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/app-shell/AppRootSurfaces.tsx#L254-L259)）、`useWorktreeJumpPaletteController` がワークスペース、開いているタブ、最近のタブ、タスク、ボット、プロジェクト、ワークツリーの作成、コマンド、設定を集めて並べる。ワークスペース画面へはこのパレットから入るため（§3.1）、コントローラーと結果の集め方は上流のまま使い、描画する面と行だけを差し替える。

| 差し替えファイル（`overrides/renderer/src/components/` 配下）      | 内容                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `worktree-jump/worktree-jump-palette-surface.tsx`                  | 上流の面を書き直す。幅 `640px`、上から `88px`、検索欄 `lg`（`15px`、アイコン `18px`）、範囲の行、結果の一覧（最大高さ `440px`）、操作の案内（`lg`、`11px`）を区切り線で分ける。検索欄の `Tab` と `Shift+Tab` で範囲を移り（絞り込みのポップオーバーの中の `Tab` は奪わない）、開き直したときは範囲を `すべて` に戻し、検索語があるときの `Esc` は検索語を消す。足したコマンドと設定の行は面の `useState` で選択を持つ |
| `worktree-jump/palette-scope.ts`（新規）                           | 副作用のない関数。上流の一覧の項目を範囲（`チャット`、`コマンド`、`設定`、`ワークスペース`）に分け、範囲ごとの件数、範囲で絞った一覧（見出しと `さらに表示` は残る項目の隣だけ残す）、`↵` の動作（`開く` か `実行`）、隠れた選択の置き換え、足した行の選択、検索語がないときのコマンドと設定の項目を作る                                                                                                              |
| `worktree-jump/palette-active-scope.ts`（新規）                    | 開いているパレットの範囲を保持する。`コマンド` と `設定` では開いているタブの行が隠れるため、`hooks/app-commands/workspace-shortcut-ipc-bridge.ts` は `Ctrl+1`〜`Ctrl+9` を `emitCmdJRowIndexJump` へ渡さない                                                                                                                                                                                                         |
| `worktree-jump/palette-chrome.tsx`（新規）                         | 範囲の行（`PaletteScopeRow`）と操作の案内（`PaletteFooter`）                                                                                                                                                                                                                                                                                                                                                          |
| `worktree-jump/use-palette-entries.ts`（新規）                     | 上流の `listEntries` に描画キーを付け、検索語がなくボットだけの検索でもタスクの URL でもないときは、上流の `availableActions` と同じ依存の値で再計算した使えるコマンド（`git-graph` は使えないときも無効の行として残す）と、設定の画面ごとの項目を末尾に足す                                                                                                                                                          |
| `worktree-jump/rows/worktree-jump-palette-project-action-rows.tsx` | コマンドと設定の行（`WorktreeJumpPaletteActionRow`）を `md`、アイコン `16px`、`13px` の見出しと 3 段目の文字色の説明の 1 行にする。`WorktreeJumpPaletteProjectRow` は `@upstream/` から再輸出する                                                                                                                                                                                                                     |
| `ui/command.tsx`                                                   | `CommandDialog` に `onEscapeKeyDown` を足し、IME の変換中でなければ呼ぶ                                                                                                                                                                                                                                                                                                                                               |
| `cmd-j/session-history-quick-action.ts`（新規）                    | コマンド `open-session-history`（ja「セッション履歴を開く」）。`navigateFromRail` で設定の破棄の確認を通し、`returnToTerminalView` で二次画面を閉じ、`setRightSidebarOpen(true)` と `setRightSidebarTab('vault', { focusVaultSearch: true })` を呼ぶ。二次画面を閉じたときは、右サイドバーが描かれてから検索欄へフォーカスを移すため、`setTimeout(0)` でもう一度 `setRightSidebarTab` を呼ぶ                          |
| `cmd-j/quick-actions.ts`                                           | 二次画面 9 種のあと、ステータスバーの切り替えの前に `openSessionHistoryAction()` を並べる                                                                                                                                                                                                                                                                                                                             |

- **範囲の分け方**: タブの項目は、`contentType` が `agent-session` か `occupantAgent` があるものを `チャット`、それ以外を `ワークスペース` にする。コマンド、プロジェクト、ボットだけの検索の操作は `コマンド`、設定は `設定`、ワークスペース、ブラウザーとシミュレーターのタブ、タスク、ボット（`extra`）、ワークツリーの作成は `ワークスペース` にする。
- **チャット画面での表示**: `use-thread-dock-frame-sync.ts` が `rightSidebarRouteRequestId` の増加を見てドックのタブを `sidebar` にするため、チャット画面では同じ操作でチャットの右ドックにセッション履歴が表示される。
- **選択**: 選択できる行は上流と同じく `さらに表示`（`hint`）を含む。範囲で隠れた項目が上流の選択になっているときは、見えている最初の項目（ワークツリーの作成を除く）を選ぶ。件数と `↵` の案内には `さらに表示` を数えず、`↵` の案内も出さない。検索語がないときに足したコマンドと設定の行は上流の選択の候補にないため、面の選択を優先し、上流の選択が変わったときは上流へ戻す。`コマンド` と `設定` の範囲では `Ctrl+1`〜`Ctrl+9` で開いているタブを開かない。
- **未実装**: ui-spec §3.9 のうち、`useSidebarChatRows` を使う高さ `52px` の 2 行のチャットの行、一致した部分のアクセントの `34%` の背景、オンとオフのスイッチと `オンにする`・`オフにする` の案内、コマンドの行のショートカットの表示、検索語がないときの `最近` の 6 件（上流の一覧のあとにコマンドと設定を足しているだけである）、`すべて` でのチャットの 5 件までの制限、検索語を空白で区切ってすべての語を含む項目を残す絞り込みは、まだない。チャットの行と一致の表示は上流の行のままである。

### 3.10 会話の見た目

ui-spec §5.1 と §5.3 の見た目は、上流の次の部品を同名で差し替えて作る（いずれも `overrides/` では新規）。

| 上流の部品                                                                      | 現在の上流の形                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 変更内容                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `native-chat/appearance/native-chat-appearance-style.ts`                        | 会話の列（`NATIVE_CHAT_TRANSCRIPT_COLUMN_CLASS`）と入力欄が同じ `--chat-content-max-width` を使い、既定 `46rem`（736px）、`wide` `60rem`、`full` で制限なし（[native-chat-appearance-style.ts#L31-L32](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/appearance/native-chat-appearance-style.ts#L31-L32)、[#L213](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/appearance/native-chat-appearance-style.ts#L213)）                                | 会話の列を最大幅 `684px`・左右の余白 `20px` にし、入力欄のピル（最大幅 `700px`、§3.3）とは別の値にする。上流の幅の設定（`wide`、`full`）との関係は §5 の未確認事項とする                                                                                                                                                                                      |
| `native-chat/messages/rows/NativeChatUserBubble.tsx`                            | ユーザーの発言の吹き出し                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 右寄せ、最大幅 `80%`、余白は上下 `10px`・左右 `16px`、角丸 `16px`、面 `bg-surface-filled`、枠線なし、`15px` にする。吹き出しの下の高さ `36px` の行に、ホバー中とフォーカス中だけ時刻と `コピー` を出す                                                                                                                                                        |
| `native-chat/tools/runs/NativeChatToolRun.tsx`、`native-chat-tool-run-label.ts` | ツール呼び出しのまとまり（`NativeChatToolRun`）と、その見出しの文（`nativeChatToolRunSentence`。種類を「, 」と「and」でつなぐ）                                                                                                                                                                                                                                                                                                                                                                                                       | 見出しを `sm`・`12px` の補助文字色にし、種類ごとの件数を `·` でつなぐ文に変える。行を高さ `28px` にし、左から `8.5px` の木の線と角丸 `6px` の曲がり角で `16px` のアイコンへつなぐ。開閉の状態は上流の `useNativeChatDisclosure`（`messages/disclosure/native-chat-disclosure-store`）でチャットごとに持つ                                                     |
| `native-chat/tools/diffs/NativeChatTurnDiffRollup.tsx`                          | 「{{count}} changed files」の見出し、`DiffLineCounts`、ファイルの行、非表示のボタン（`NativeChatCardHideButton`）を持つ枠つきのカード。表示件数は `NATIVE_CHAT_TURN_DIFF_FILE_LIMIT = 20` で畳む（[NativeChatTurnDiffRollup.tsx#L95-L147](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/tools/diffs/NativeChatTurnDiffRollup.tsx#L95-L147)、[native-chat-turn-diffs.ts#L130](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/native-chat/tools/native-chat-turn-diffs.ts#L130)） | Synara の変更ファイルのカードにする。外枠と行の区切りは ui-spec §1.3 の値、角丸 `10px`、見出しの面 `#ffffff08`。見出しの右に `元に戻す`、`レビュー`、開閉の矢印を置く。ファイルの行は `md` とし、5 件を超えたら畳む。件数は `visibleWithOverflow` に `5` を渡して変え、共有の定数は変えない。ファイルを開く処理は上流の `useNativeChatChangedFileOpen` を使う |
| `native-chat/conversation/turns/NativeChatWorkingStatus.tsx`                    | 作業中の表示                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 作業中の行（`sm`、`13px`）にする。`16px` の 8 本の破線のリング（`4.8s` の周期のうち `3.9s` で 2 回転）、`7s` ごとに切り替わる言葉、1 秒ごとに更新する経過時間を並べる                                                                                                                                                                                         |

会話の領域の上端と下端は、常に `24px` を `mask-image` でフェードさせる。`元に戻す` が何を元に戻すか、非表示のボタンを残すか、作業中の言葉の一覧は §5 の未確認事項とする。

---

## 4. Phase 3 と関連トラック

### 4.1 `src/main/acp/acp-dialects/` のプロバイダ別連携課題

`src/main/acp/acp-dialects/` が扱うのは ACP 接続プロバイダのみであり（[acp-launch-registry.ts#L176-L197](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/launch/acp-launch-registry.ts#L176-L197)）、Claude（`src/main/claude/`）・Codex（`src/main/codex/structured/`）・Pi（`src/main/pi/`）はそれぞれ独立した構造化アダプターを持つ（[structured-agent-runtime-metadata.ts#L161-L207](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/runtime/agent-session/installation/structured-agent-runtime-metadata.ts#L161-L207)）。

**サブエージェントイベント粒度と直接 Steer の現状ギャップ**

| 接続先                        | 確認済み観測粒度                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 直接 `Steer` の現状と Phase 3 方針                                                                                                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenCode / OpenCode2          | `OPENCODE_CHILD_SESSION_CAPABILITY` により状態・親子・逐次本文・思考・ツール行を取得（[opencode-child-sessions.ts#L11-L103](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/acp-dialects/opencode-child-sessions.ts#L11-L103)）                                                                                                                                                                                                                                                                                                                              | 停止のみ接続済み（[acp-structured-child-stop.ts#L94-L124](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/turns/acp-structured-child-stop.ts#L94-L124)）。ACP 子入力能力を確認できた場合のみ有効化 |
| Grok                          | spawn・progress・finished とツール由来結果を取得、逐次本文・ツール中継は未接続（[grok-subagents.ts#L92-L183](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/acp-dialects/grok-subagents.ts#L92-L183)）                                                                                                                                                                                                                                                                                                                                                      | 停止は `grok-subagent-stop.ts` で接続済み。`AcpChildSessionReport` への逐次正規化を追加後、子入力 API 有無を実機確認                                                                                            |
| Antigravity                   | 親自発ターン再開・失敗通知のみ、ACP 子の識別・本文は未接続（[antigravity-dialect.ts#L229-L304](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/acp-dialects/antigravity-dialect.ts#L229-L304)）                                                                                                                                                                                                                                                                                                                                                              | 実機 ACP 通知を採取し `AcpChildSessionReport` へ正規化。子入力 API は未確認                                                                                                                                     |
| Kilo / MiMo / OMP / 他 10 ACP | Kilo・MiMo は OpenCode dialect 流用、OMP と他 10 種は個別子マッパーなし（[acp-child-sessions.ts#L30-L90](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/timeline/acp-child-sessions.ts#L30-L90)）                                                                                                                                                                                                                                                                                                                                                           | 各配布版の通知仕様確認後に段階接続                                                                                                                                                                              |
| Claude / Codex / Pi           | Claude は `parent_tool_use_id`、Codex は `subAgentActivity`、Pi は管理拡張 `setStatus/orca-subagents`（[claude-subagent-linkage.ts#L44-L110](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/claude/subagents/claude-subagent-linkage.ts#L44-L110)、[codex-subagent-activity.ts#L13-L110](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/codex/structured/background-work/codex-subagent-activity.ts#L13-L110)、[rpc-child-work-roster.ts#L27-L65](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/pi/rpc/rpc-child-work-roster.ts#L27-L65)） | 現状 `src/shared/rpc-contract/` に子 `agentId` 宛先 RPC なし。`agentSession.subagentSteer` を新設し、Codex 子 thread への `turn/steer` 等を検証済み接続先から段階広告                                           |

```ts
export type ThreadDeliveryCapabilities = Readonly<{
  queue: 'host-v2' | 'unavailable'
  rootSendNow: 'inject' | 'interrupt-and-send' | 'next-turn'
}>

export type SubagentTranscriptCapability = 'none' | 'summary' | 'streamed'

export type SubagentSteerCapability =
  | { kind: 'unavailable' }
  | { kind: 'live'; executionId: string }

export type SubagentSteerRequest = Readonly<{
  envelope: AgentSessionMutationEnvelope
  agentId: string
  expectedExecutionId: string
  text: string
}>

export type SubagentSteerResult =
  | { kind: 'accepted'; submissionId: string }
  | { kind: 'refused'; reason: 'unsupported' | 'stale' | 'blocked' }
  | { kind: 'unconfirmed'; operationId: string }

export function steerSubagent(request: SubagentSteerRequest): Promise<SubagentSteerResult>
```

### 4.2 日本語訳の二層管理

renderer の i18n カタログは [i18n.ts#L27-L69](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/i18n/i18n.ts#L27-L69) で `locales/ja.json?url` を非同期 fetch して読み込んでいる。日本語訳の保守負荷と上流乖離を最小化するため、以下の二層管理を適用する。

- **汎用訳（上流 PR 層）**: 既存 UI 文言の自然な日本語化や翻訳漏れ修正などの汎用改善は `stablyai/orca` への上流 PR として統合し、`overrides/` 側に `ja.json` 全体の複製を持たない。
- **個人固有訳（実行時のキーマージ層）**: 個人カスタム項目（`Ctrl+K` ページ遷移項目や個人用語調整）だけを `overrides/renderer/src/i18n/ja.overrides.json` にキー単位の差分 JSON として保持する。この層は実装済みである。`overrides/renderer/src/i18n/ja-overrides-catalog.ts` は、renderer の実行時に `ja.overrides.json` を `i18n.addResources` で `ja` の `translation` に足す。上流の `ja.json` があとから読み込まれたときは、i18n の store の `added` イベントで同じマージをやり直す。このモジュールは、`overrides/` の部品（`SidebarHeader.tsx`、`SidebarToolbar.tsx`、`quick-actions.ts`、`sidebar-chats/` の各部品など）が副作用 import で読み込む。

### 4.3 補助プロセスの Rust 軽量化トラック

セッション履歴インデックス構築を担当する `session-scanner`（[session-scanner-service-spawn.ts#L59-L79](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/ai-vault/scan-service/session-scanner-service-spawn.ts#L59-L79)）およびファイル監視を担う `@parcel/watcher`（[package.json#L244](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L244)、[parcel-watcher-process-entry.ts](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/ipc/filesystem/watcher-process/parcel-watcher-process-entry.ts)）は独立した補助プロセス境界で動作している。これらを Rust 製バイナリへ差し替える軽量化作業は、Phase 0〜2 の基盤および UI 変更が安定した後に別トラックとして切り出し、Phase 0〜2 のリリースや上流追従サイクルと結合させない。

---

## 5. 未確認事項と実機検証項目

### 5.1 ui-spec で決まっていない点

次の点は ui-spec.md が決めていないため、本書でも決めない。ui-spec を更新してから設計に反映する。

| Phase   | 項目                                  | 決める内容                                                                                                                                                                                                                                                                                                                                                                                       |
| ------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Phase 1 | 一般の入力欄と select のトリガー      | ui-spec §1.3 と §1.4 は、入力欄（ui-spec §4.4）の縁とコマンドパレットの検索欄の高さだけを決めている。ダイアログなどの入力欄と select のトリガーの面の色、`input` の高さを決める                                                                                                                                                                                                                  |
| Phase 1 | ダイアログとシートの本体              | ui-spec §1.2 の浮動面の一覧にダイアログとシートが入っていない。本体の面の色、ぼかし、影を決める                                                                                                                                                                                                                                                                                                  |
| Phase 1 | 本文の行の中のボタン                  | `button.tsx` の `chip`、`chip-padded`、`chip-flush`（いずれも `h-4`、`16px`）と `xs-compact`（`h-5`、`20px`）を 3 段階の高さに含めるかを決める（[button.tsx#L112-L113](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/ui/button.tsx#L112-L113)、[#L147-L153](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/ui/button.tsx#L147-L153)） |
| Phase 2 | 期間の区分の境界                      | `今日` と `昨日` を暦日で区切るか経過時間で区切るか、`過去 7 日間` が `今日` と `昨日` を含むかを決める                                                                                                                                                                                                                                                                                          |
| Phase 2 | 失敗の状態の終わり                    | 失敗の行が `優先` から外れる条件（チャットを開いたとき、次のターンが成功したときなど）を決める                                                                                                                                                                                                                                                                                                   |
| Phase 2 | プロジェクトを解決できない行          | ui-spec の整理した表示には「その他」のグループがない。プロジェクトを解決できない行をどこに置くかを決める                                                                                                                                                                                                                                                                                         |
| Phase 2 | 表示オプションの `表示` の保存先      | ui-spec §3.6 の対応先 `VIEW_OPTIONS` は上流の構造と合わない（本書 §3.6 の 5.）。`worktreeCardProperties` を使うか新しい UI 設定にするかを決める。`場所 (プロジェクトとホスト)` のプロジェクトには上流に対応する値がない                                                                                                                                                                          |
| Phase 2 | `ボットで作成` の絞り込み             | 上流の `WorkspaceRowFilters` に対応する項目がない。新しい UI 設定にするか、項目を外すかを決める                                                                                                                                                                                                                                                                                                  |
| Phase 2 | 会話の列の幅と文字の大きさ            | ui-spec §5.1 は列の最大幅 `684px` と本文 `15px` を決めている。上流の幅の設定（既定、`wide`、`full`）と文字の大きさの設定を残すかを決める                                                                                                                                                                                                                                                         |
| Phase 2 | 変更ファイルのカード                  | `元に戻す` がターンのファイルの変更を戻すのか、上流の巻き戻し（`NativeChatRewindAction`）を使うのかを決める。上流のカードにある非表示のボタン（設定 `nativeChatTurnDiffSummary`）を残すかも決める                                                                                                                                                                                                |
| Phase 2 | 作業中の言葉                          | ui-spec §5.3 は「考えています」「読み進めています」を例に挙げるだけである。言葉の一覧と順序を決める                                                                                                                                                                                                                                                                                              |
| Phase 2 | リサイズハンドルの線の色              | ui-spec の未確認事項のとおり、`index.tsx` を差し替えずに `overrides/` の CSS だけで線の色を変えられるかが決まっていない。§3.8 の方法で足りない場合の扱いを決める                                                                                                                                                                                                                                 |
| Phase 2 | ui-spec の「未確認事項」のほかの 2 点 | タッチとモバイルでのホバー表示、参照用モックの会話ペインのヘッダーとタイトルバーの関係は、それぞれホバー中だけの操作（§3.2、§3.6）、`AppWorkspaceShell`（§3.1）の設計に影響する                                                                                                                                                                                                                  |

### 5.2 実機検証項目

| Phase   | 未確認項目                                          | 実機検証手順・確認基準                                                                                                                                                                                                                                                                                                                                                |
| ------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0 | dev（`bundledDev`）での差し替え                     | 本番ビルド（`build:electron-vite`）では、`@/` と相対 import の双方で差し替えが効くことを以前の基準（`v1.4.287`）で確認した。現在の基準コミット（`upstream-base.txt`）では再確認していない。`pnpm dev` でも差し替えが効くか、dev 実行中に override を追加・削除したときに再読み込みされるかは未確認                                                                    |
| Phase 0 | `build:win` 署名なし動作と `--dir` フォールバック   | 署名用環境変数なしで `pnpm run build:win` を試行し、NSIS インストーラー生成が失敗する場合は `electron-builder --config config/electron-builder.config.cjs --win --dir` で実行可能出力を確認する                                                                                                                                                                       |
| Phase 1 | リンクのない上流コードの記述                        | 本書の `file:///` リンクは、`upstream-base.txt` の基準コミットを土台にした作業ツリーで、リンク先のファイルと行の範囲があることを検査した。リンクを付けていない記述（`components/ui` 差し替え表の各ファイルの固定色や影の値など）は、この基準で照合していない。各ファイルを差し替える前に上流の現行コードと照合する                                                    |
| Phase 1 | Tailwind v4 `@source` 検出範囲                      | `overrides/renderer/src` 配下のみに書かれたユーティリティクラスが生成 CSS に含まれるかを実ビルド出力で確認する                                                                                                                                                                                                                                                        |
| Phase 1 | 端末配色追従設定時のトークン優先順位                | `.native-chat-appearance` の `--chat-source-*` が有効な設定で `charcoal-tokens.css` の面色が適用されるか実機確認する                                                                                                                                                                                                                                                  |
| Phase 1 | 古いキーバインドプロファイルでの `Ctrl+K`           | 既存プロファイル環境で `Ctrl+K` が `worktree.palette` と `terminal.clear` のどちらに割り当たるか確認する                                                                                                                                                                                                                                                              |
| Phase 1 | アカウント切替・ログアウト時の使用量 push 通知      | アカウント切替・サインアウト・期限切れ発生時に `rateLimits:update` の push が発火し、`UsageMeterChip` / `UsageMeterPanel` が即座に更新されるか確認する                                                                                                                                                                                                                |
| Phase 1 | Antigravity の実ウィンドウ表示値と OpenCode Go 対応 | 実機 `RateLimitState` の `antigravity.buckets` における `group` 名（`Gemini ` プレフィックス有無）および `opencodeGo` の実表示値を確認する                                                                                                                                                                                                                            |
| Phase 1 | 会話ペインのカードの色                              | `--chat-canvas-mix: 3.5%` の会話ペインが、`rgba(237, 237, 239, 0.035)` を `#0e0e10` に重ねた色と一致するかを、CDP のスクリーンショットで色を測って確認する                                                                                                                                                                                                            |
| Phase 1 | メニューのホバーとキーボード選択の区別              | Radix のメニューの行が、ポインターのホバーとキーボードでの移動を区別できる属性を持つかを確認する（未確認）。区別できない場合、`ROW_HIGHLIGHT_CLASS` の 2 色（`#ffffff0d` と `#ebebeb17`）を分けられない                                                                                                                                                               |
| Phase 2 | プロバイダカタログ初回取得時間とリモート添付転送    | 各配布版プロバイダでのドラフト開始時カタログ取得遅延と、リモートホスト向け添付ファイル転送の成否を実機で確認する                                                                                                                                                                                                                                                      |
| Phase 2 | 単色 `A\` SVG の 12px と 14px の視認性              | `ModelProviderIcon` の `A\` グリフを、モデルのチップ（`size={12}`）、モデル選択ポップオーバーの全行、使用量チップ（`size={14}`）へ描画し、高 DPI / 標準 DPI で文字潰れがないか目視確認する                                                                                                                                                                            |
| Phase 2 | 実行中の判定の出所                                  | 起動中、停止処理中、実行中の子セッションを、`AgentListStatus` か Activity のスレッドのどの値で読めるかを確認する                                                                                                                                                                                                                                                      |
| Phase 2 | チャットの行とホバーカードの値の出所                | エージェント、実行中のサブエージェントの件数、ブランチかフォルダーのパス、リモートホスト名、PR の番号と状態、ホバーカードの値（ワークスペースのステータス、スリープ中、Issue、ポート、メモ、作成元）を、`toRowSources` の入力（構造化セッションのタブ、Activity のスレッド、`repos`）と上流の store から読めるかを確認する                                            |
| Phase 2 | フォルダーワークスペースのプロジェクト              | 現在のコードでは、`resolveRepo` が `getRepoIdFromWorktreeId` でワークスペースの ID から `Repo` を引く。フォルダーワークスペースの ID も `repoId::path` の形のため、行は `kind: 'folder'` の `Repo` へ解決されるとコードから読める（§3.6 の 2.）。フォルダーワークスペースでチャットを開き、プロジェクト別表示でそのフォルダーの見出しの下に行が出るかを実機で確認する |
| Phase 2 | 承認のピルの答え                                    | 稼働中のプロバイダが出した承認で、ピルのボタンが選択肢を送り、承認が閉じることを確認する                                                                                                                                                                                                                                                                              |
| Phase 2 | リサイズハンドルの線の色                            | §3.8 の CSS を `overrides/renderer/src/assets/main.css` に加えたビルドで、つかむ要素のホバー中、押下中、ドラッグ中（`isResizing`）の線の色が `#ffffff2e` になるかを、CDP のスクリーンショットで色を測って確認する。ドラッグ中のつかむ要素に付く `bg-ring/10` の面が残るかも確認する                                                                                   |
| Phase 2 | 右ペイン移動時の端末 xterm 再フィット・出力保持     | ドックの `Terminal` タブへ端末を移動した際、文字サイズ再計算・フォーカス・既存出力が維持されるか確認する                                                                                                                                                                                                                                                              |
| Phase 2 | 旧ホスト再接続時の同一テキスト再送識別              | 旧ホスト環境で再接続中に完了した同一テキスト応答の活動判定が誤解除を起こさないか確認する                                                                                                                                                                                                                                                                              |
| Phase 3 | 各配布版の子通知粒度と直接 `Steer` 受理             | Codex 子 thread への `turn/steer`、Claude SDK・OpenCode・Grok・Antigravity・Pi 管理拡張それぞれで子セッション宛て入力と逐次イベントが受理されるか実機検証する                                                                                                                                                                                                         |
