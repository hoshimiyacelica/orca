# Orca 個人カスタマイズ実装設計・移行計画

対象リポジトリ: `C:\devs\github.com\hoshimiyacelica\orca`（基準は [upstream-base.txt](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/upstream-base.txt) に記録した上流 `main` のコミット）

本書は、個人用カスタマイズ層 `overrides/` の構築・リポジトリ構成・上流追従基盤（Phase 0）から、UI トークン・部品差し替え・静かな外殻・使用量メーター・セッション履歴 1 行化（Phase 1）、1 行ヘッダ・受信箱＋完了バー・下書き＋単色アイコン付きモデル選択・末尾キュー・統合右ペイン（Phase 2）、およびプロバイダ連携拡張・二層 i18n・補助プロセス軽量化トラック（Phase 3 以降）までの実装契約と上流コード対応を定義する。実機で未検証の挙動および実測待ち項目は [§5 未確認事項と実機検証項目](#5-未確認事項と実機検証項目) に分離する。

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

| 項目                 | 内容                                                                                                                       | 出典                                                                                                                                                                                                                                                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ツールチェーン       | Vite 8.3.6 / electron-vite ^6 / TypeScript ^7.0.2 / Tailwind ^4.3.5                                                        | [package.json#L326](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L326)、[#L399](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L399)、[#L395](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L395)、[#L390](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L390)  |
| renderer alias       | `@renderer` と `@` の双方が `src/renderer/src` を指す                                                                      | [electron.vite.config.ts#L267-L277](file:///C:/devs/github.com/hoshimiyacelica/orca/electron.vite.config.ts#L267-L277)                                                                                                                                                                                                      |
| renderer plugins     | `react`、`tailwindcss`、KaTeX の woff2 限定、ロケール JSON の圧縮、pdfjs、cache retention の 6 点                          | [electron.vite.config.ts#L278-L285](file:///C:/devs/github.com/hoshimiyacelica/orca/electron.vite.config.ts#L278-L285)                                                                                                                                                                                                      |
| plugin 実行順序      | Vite 8 は alias plugin を `prePlugins` より前に配置し、bundled 環境では rolldown の native `viteAliasPlugin` に差し替わる  | [node.js#L34061-L34088](file:///C:/devs/github.com/hoshimiyacelica/orca/node_modules/vite/dist/node/chunks/node.js#L34061-L34088)                                                                                                                                                                                           |
| renderer root と dev | 既定 root は `./src/renderer`、dev では `experimental.bundledDev: true` が有効                                             | [lib-DoUt4oMD.js#L573](file:///C:/devs/github.com/hoshimiyacelica/orca/node_modules/electron-vite/dist/chunks/lib-DoUt4oMD.js#L573)、[renderer-bundled-dev.ts#L4-L20](file:///C:/devs/github.com/hoshimiyacelica/orca/config/build-plugins/renderer-bundled-dev.ts#L4-L20)                                                  |
| 並列ビルド・配布経路 | `config/electron-vite-target.config.cts` が `electronViteConfig` を共有し、release の web は `out/renderer` から射影される | [electron-vite-target.config.cts#L1-L15](file:///C:/devs/github.com/hoshimiyacelica/orca/config/electron-vite-target.config.cts#L1-L15)、[project-renderer-web-client.mjs#L15-L19](file:///C:/devs/github.com/hoshimiyacelica/orca/config/scripts/development/web-client/project-renderer-web-client.mjs#L15-L19)           |
| CSS と tsconfig      | `main.tsx` 等は相対パスで `assets/main.css` を読み込み、renderer の型検査は `config/tsconfig.tc.web.json` が担当する       | [main.tsx#L4](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/main.tsx#L4)、[tsconfig.web.json#L17-L20](file:///C:/devs/github.com/hoshimiyacelica/orca/config/tsconfig.web.json#L17-L20)、[tsconfig.tc.web.json#L1-L2](file:///C:/devs/github.com/hoshimiyacelica/orca/config/tsconfig.tc.web.json#L1-L2) |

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
  i18n/
    ja.overrides.json
  renderer/
    src/
      app-shell/
        AppWorkspaceShell.tsx
      assets/
        charcoal-tokens.css
        main.css
      components/
        cmd-j/
          quick-actions.ts
        icons/
          ModelProviderIcon.tsx
        native-chat/
          NativeChatMessageList.tsx
          NativeChatStructuredSession.tsx
          composer/
            editor/
              use-native-chat-composer-keydown.ts
          pane/
            routing/
              StructuredAgentSessionPaneOverlayLayer.tsx
          queue/
            NativeChatQueuedMessageList.tsx
          session/
            options/
              controls/
                NativeChatModelCombobox.tsx
                NativeChatSessionOptionPickers.tsx
          subagents/
            NativeChatSubagentTranscripts.tsx
            use-structured-native-chat-subagents.tsx
          tools/
            tasks/
              NativeChatStructuredSessionStatus.tsx
        right-sidebar/
          RightSidebar.tsx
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
          chrome/
            SidebarNav.tsx
            SidebarToolbar.tsx
        tab-group/
          TabGroupPanel.tsx
          retained-pane/
            RetainedPaneHost.tsx
        terminal/
          workbench/
            TerminalLegacyTerminalPanes.tsx
            TerminalTitlebarTabs.tsx
        terminal-pane/
          mounting/
            TerminalOverlaySlot.tsx
            TerminalPaneOverlayLayer.tsx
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
        usage-meter/
          UsageMeterChip.tsx
          UsageMeterPanel.tsx
          usage-meter-model.ts
      features/
        thread-workspace/
          CompletedSectionBar.tsx
          ThreadRightPaneHost.tsx
          draft-model.ts
          inbox-state.ts
      hooks/
        app-commands/
          workspace-shortcut-ipc-bridge.ts
  scripts/
    check-overrides.mjs
    generate-override-contracts.mjs
    sync-upstream.mjs
  .gitignore
  tsconfig.node.json
  tsconfig.web.json
  upstream-base.txt
```

`overrides/` の外には、ルートの `electron.vite.config.js` だけを置く。

---

## 2. Phase 1: 配色トークン・`components/ui`・静かな外殻・使用量メーター・履歴

### 2.1 CSS トークン構成

Tailwind v4 は設定ファイルを持たず（[components.json#L4-L10](file:///C:/devs/github.com/hoshimiyacelica/orca/components.json#L4-L10)）、[main.css#L60-L231](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/assets/main.css#L60-L231) の `@theme inline` が `--color-*` を CSS 変数へ結び付けている。JS 入口が相対パスで import する `assets/main.css`（[main.tsx#L4](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/main.tsx#L4)）だけを差し替え、組み込み Dark テーマ選択時に 3 段のチャコール面色（キャンバス `#141414`、サイドバー／右ペイン `#191919`、入力欄／選択行 `#222222`）を適用する。

`overrides/renderer/src/assets/main.css` では上流の `src/renderer/src/assets/main.css` に続けて `charcoal-tokens.css` を読み込み、renderer root（`./src/renderer`）外のクラスを確実に生成するため `@source '../';` を指定する。

```css
@import '../../../../src/renderer/src/assets/main.css';
@import './charcoal-tokens.css';
@source '../';
```

`overrides/renderer/src/assets/charcoal-tokens.css` は `.dark` スコープで面色・境界線・チャット配色変数を上書きし、あわせて `--app-surface-divider`（パネルおよびペインの境界区切り線）・`--surface-border`（汎用浮遊面およびカード枠線）を定義し、`@media (prefers-reduced-motion: reduce)` でトランジションとアニメーションを抑止する。`--destructive`・`--status-warning`・`--status-success`・diff／git 色およびライトテーマ（`:root`）は維持する。なお、プラグインテーマは `document.documentElement.style.setProperty` によりインラインスタイルで変数を上書きするため（[document-theme.ts#L145-L155](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/app-shell/appearance/document-theme.ts#L145-L155)）、利用時は組み込みの Dark テーマを選択する。

```css
.dark {
  --background: #141414;
  --foreground: #eaeaea;
  --editor-surface: #141414;
  --card: #191919;
  --card-foreground: #eaeaea;
  --popover: #191919;
  --popover-foreground: #eaeaea;
  --floating-surface: rgb(25 25 25 / 0.97);
  --dialog-surface: rgb(25 25 25 / 0.98);
  --primary: #eaeaea;
  --primary-foreground: #141414;
  --secondary: #222222;
  --secondary-foreground: #eaeaea;
  --muted: #222222;
  --muted-foreground: #a0a0a0;
  --accent: #222222;
  --accent-foreground: #eaeaea;
  --border: rgb(255 255 255 / 0.06);
  --input: rgb(255 255 255 / 0.1);
  --ring: #5c5c5c;
  --surface-border: rgb(255 255 255 / 0.08);
  --app-surface-divider: rgb(255 255 255 / 0.06);
  --sidebar: #191919;
  --sidebar-foreground: #eaeaea;
  --sidebar-primary: #eaeaea;
  --sidebar-primary-foreground: #141414;
  --sidebar-accent: #222222;
  --sidebar-accent-foreground: #eaeaea;
  --sidebar-border: var(--app-surface-divider);
  --sidebar-ring: #5c5c5c;
  --worktree-sidebar: #191919;
  --worktree-sidebar-foreground: #eaeaea;
  --worktree-sidebar-accent: #222222;
  --worktree-sidebar-accent-foreground: #eaeaea;
  --worktree-sidebar-border: var(--app-surface-divider);
  --worktree-sidebar-ring: #5c5c5c;
  --chat-canvas-mix: 0%;
  --chat-user-message: #191919;
  --chat-composer-mix: 0%;
  --chat-composer-base: #222222;
  --chat-muted-foreground: #949494;
  --tab-bar: #141414;
  --split-divider: #2a2a2a;
  --split-divider-hover: #3a3a3a;
  --unread: #eaeaea;
  --ai-action-accent: #eaeaea;
  --terminal-pane-locate: #a0a0a0;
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

上流の `src/renderer/src/components/ui/` 配下には非テストファイルが **53 ファイル** 存在する。このうち固定色・影・ぼかし・密度を調整する **20 ファイル** を対象とし、トークン参照のみの **33 ファイル** は CSS トークン継承のみで対応する。

**部品ファイルの書き直し**

対象 20 ファイルは、すべて `overrides/renderer/src/components/ui/` に書き直したファイルを置き、見た目の規則を部品のクラスに直接持たせる。CSS で部品の見た目を上書きするファイルは置かない。上流の部品は呼び出し側の `className` を `cn()`（tailwind-merge）で最後に合成するので、呼び出し側の指定は書き直した部品のクラスより優先される。

共通のクラスは `overrides/renderer/src/components/ui/flat-surface-classes.ts` に定義し、各部品はこのファイルから読み込む。

| 定数                     | 役割                                                    |
| ------------------------ | ------------------------------------------------------- |
| `FLOATING_SURFACE_CLASS` | 浮遊面（`bg-popover`、1px の `border-border`、影なし）  |
| `FIELD_SURFACE_CLASS`    | テキスト入力欄（`bg-secondary`、1px の `border-input`） |
| `FOCUS_RING_CLASS`       | キーボードフォーカス時だけの 1px の `--ring` 輪郭       |
| `INVALID_CLASS`          | `aria-invalid` の枠線と輪郭                             |
| `ROW_HIGHLIGHT_CLASS`    | 行の focus・highlighted 時の `bg-accent`                |
| `OVERLAY_CLASS`          | ダイアログとシートの背面（`bg-black/40`）               |
| `CONTROL_HEIGHT`         | 高さ（通常 `h-7`、小 `h-6`、入力欄 `h-8`）              |
| `ICON_CONTROL_SIZE`      | アイコンボタンの大きさ（通常 `size-7`、小 `size-6`）    |

上流が書き直したファイルを変えると、`sync-upstream.mjs` が作る PR の本文に、その変更が確認項目として載る。上流の変更を読み、書き直したファイルに手で取り込んでから PR をマージする。

`check-overrides.mjs` の CSS 属性検査は、`overrides/renderer/src` の CSS が `data-slot`・`data-variant`・`data-size` をセレクタに使う場合だけ働く。部品を CSS で上書きしない現在は、検査対象がない。

**公開 API 互換規則**

- ファイルを差し替える部品は、上流のすべての名前付き／既定エクスポートおよび Props 型を維持する（`overrides/scripts/check-overrides.mjs` で機械検証）。
- `cva` の `variant` と `size`、`data-slot` などの属性、Radix の部品構成、イベント処理は、上流にあるものを 1 つも削除しない。変えるのはクラスと装飾だけにする。上流の `button.tsx` には `variant` が 33 種、`size` が 27 種ある（v1.4.287 時点）。
- 見た目の基準は平坦・無影（`shadow-none`、`backdrop-blur` 除去）・細線境界（`border-border` / `--surface-border`）とし、メニュー項目と標準ボタンの高さを `28px`、小さいボタンとバッジの高さを `24px`、単行入力の高さを `32px` に統一する。

**対象 20 ファイルの変更内容**

すべて `overrides/renderer/src/components/ui/` に置く。`command.tsx` が読み込む `command-list-variants.ts` も、選択行の色と高さを変えるため書き直す。

| ファイル                                  | 変更内容                                                                                                                                                                           |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `menu-surface.ts`                         | `FLOATING_SURFACE_CLASS` にし、多層の影と `border-menu-border` を外す                                                                                                              |
| `menu-item.ts`                            | focus 行と選択行を `bg-accent` にし、既定の行を `28px`、`compact` を `24px`、`header-chip` を `h-6` にする。区切り線は `bg-border`                                                 |
| `dropdown-menu.tsx`・`context-menu.tsx`   | 浮遊面を `menu-surface.ts` の定義にそろえ、ダーク専用の行の色を外す                                                                                                                |
| `popover.tsx`・`hover-card.tsx`           | `FLOATING_SURFACE_CLASS` にし、影とぼかしを外す                                                                                                                                    |
| `select.tsx`                              | トリガーを `FIELD_SURFACE_CLASS` にし、高さを `default` 32px・`sm` 28px・`xs` 24px にする。展開面は `FLOATING_SURFACE_CLASS`、項目は 28px                                          |
| `command.tsx`・`command-list-variants.ts` | パレットを `FLOATING_SURFACE_CLASS` にし、選択行を `bg-accent`、メニュー型の行を 28px にする                                                                                       |
| `tooltip.tsx`                             | `FLOATING_SURFACE_CLASS` にし、`showArrow` の既定を `false`、`sideOffset` の既定を `4` にする                                                                                      |
| `dialog.tsx`・`sheet.tsx`                 | 本体を `bg-popover`・`border-border`・影なしにし、背面を `OVERLAY_CLASS` にする                                                                                                    |
| `card.tsx`                                | 枠線を `border-border` にし、影を外す。`notice` は notice 用の変数の枠線と面を保つ                                                                                                 |
| `tabs.tsx`                                | 一覧の背景を透明にし、選択タブを `bg-accent` にする。一覧の既定の高さは `h-7`                                                                                                      |
| `switch.tsx`                              | オン状態を `bg-foreground/80` にし、つまみの影を外す                                                                                                                               |
| `progress.tsx`                            | 既定の高さを `3px`、トラックを `bg-secondary` にする                                                                                                                               |
| `button.tsx`                              | `default`・`menu`・`icon` を 28px、`sm`・`responsive-sm`・`icon-sm` を 24px にする。影とホバー時の枠線を外し、`destructive` を `bg-destructive text-destructive-foreground` にする |
| `badge.tsx`                               | 既定の高さを `h-6` にする（`promptPill` と `link` は `h-auto`）。影を外し、`destructive` を `bg-destructive text-destructive-foreground` にする                                    |
| `ButtonKeyHint.tsx`                       | 枠線を `border-current/20` にする                                                                                                                                                  |
| `input.tsx`・`textarea.tsx`               | `FIELD_SURFACE_CLASS` にし、`input` の高さを `h-8` にする。ダーク専用の背景指定を外す                                                                                              |

**トークン継承のみの残余 33 ファイル**

`accordion.tsx`, `activity-portal-container.tsx`, `breadcrumb-button.tsx`, `button-group.tsx`, `checkbox.tsx`, `collapsible.tsx`, `color-picker.tsx`, `dialog-layout-context.ts`, `dialog-parts.tsx`, `label.tsx`, `LoadingSpinner.tsx`, `local-only-menu-hint.tsx`, `menu-item-closing-focus.ts`, `menu-pointer-exit-close.ts`, `menu-pointer-highlight.ts`, `month-calendar.tsx`, `portal-container-context.ts`, `prevent-secondary-menu-selection.ts`, `radio-group.tsx`, `repo-multi-combobox.tsx`, `scroll-area.tsx`, `security-surface.tsx`, `separator.tsx`, `ShortcutKeyCombo.tsx`, `slider.tsx`, `sonner.tsx`, `spinner-phase.ts`, `toaster-modal-layer.ts`, `toggle.tsx`, `toggle-group.tsx`, `truncated-sidebar-label.tsx`, `use-overlay-focus-scope.ts`, `virtualized-list.tsx`

### 2.3 静かな外殻と `Ctrl+K`

[AppWorkspaceShell.tsx#L141-L171](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/app-shell/AppWorkspaceShell.tsx#L141-L171) が描画する二次画面（`settings`, `skills`, `plugins`, `artifacts`, `tasks`, `automations`, `activity`, `space`, `mobile`）を維持しつつ、サイドバー上部の常設画面ボタンを非表示化し、`Ctrl+K`（`worktree.palette`、[definitions-core-1.ts#L35-L42](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/keybindings/definitions-core-1.ts#L35-L42)）へ遷移導線を集約する。

左端レイル（`AppRail`）は、上流の [app-rail-layout.ts#L4-L14](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/app-rail/app-rail-layout.ts#L4-L14) の `selectAppRailVisible` が `settings.experimentalAppRail === true` のときだけ表示する実験機能である。既定ではレイルが表示されないため、`app-rail-layout.ts` は差し替えず、設定の `experimentalAppRail` を有効にしない運用で非表示を保つ。

| 差し替えファイル                           | 内容                                                                                                                                                                                                                         |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/sidebar/chrome/SidebarNav.tsx` | 検索欄の行だけを描画し、`shouldShow*` の 5 関数は `@upstream/` から再輸出する（[SidebarNav.tsx#L20-L49](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/chrome/SidebarNav.tsx#L20-L49)） |
| `components/cmd-j/quick-actions.ts`        | 上流項目（[quick-actions.ts#L84-L249](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/cmd-j/quick-actions.ts#L84-L249)）の末尾に二次画面 9 種への遷移アクションを追加する                        |

```ts
export {
  shouldShowMobileButton,
  shouldShowAutomationsButton,
  shouldShowArtifactsButton,
  shouldShowSkillsButton,
  shouldShowAgentDashboardButton
} from '@upstream/components/sidebar/chrome/SidebarNav'

declare const QuietSidebarNav: React.NamedExoticComponent<object>
export default QuietSidebarNav
```

```ts
import type { LucideIcon } from 'lucide-react'
import type { AppState } from '@/store/types'
import type { CmdJQuickAction } from '@upstream/components/cmd-j/quick-actions'

export * from '@upstream/components/cmd-j/quick-actions'

type ShellPageId = Exclude<AppState['activeView'], 'terminal'>

type ShellPage = {
  id: ShellPageId
  titleKey: string
  englishTitle: string
  icon: LucideIcon
  open: () => void
}

declare const SHELL_PAGES: readonly ShellPage[]
export const getCmdJQuickActions: () => CmdJQuickAction[]
```

`SHELL_PAGES` は 9 画面の表で、見出しには上流の翻訳キーを使う。アクションの検索語は、翻訳後の見出し、英語名、`open <英語名>`、画面 ID である。パレットはクエリが 2 文字以上のときだけアクションを表示する（[palette-results.ts#L272](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/cmd-j/palette-results.ts#L272)）。

遷移処理は `tasks`, `automations`, `artifacts`, `skills`, `plugins`, `mobile` では `activateRailDestination(id)`（[app-rail-destinations.ts#L81-L92](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/app-rail/app-rail-destinations.ts#L81-L92)）を呼び、`space` と `activity` では `navigateFromRail`（[app-rail-navigation.ts#L145-L147](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/app-rail/app-rail-navigation.ts#L145-L147)）経由で各 store アクションを呼び出し、Settings の未保存破棄確認を迂回しない。`settings` は表示中でなければ `openSettingsPage()` を呼ぶ。`openSpacePage()` は `window.api.workspaceSpace.openWindow` があれば別ウィンドウを開く（[ui-slice-view-actions.ts#L74-L79](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/store/slices/ui/ui-slice-view-actions.ts#L74-L79)）。

差し替えた `SidebarNav` は検索ボタンだけを描画し、上流が描画していたセットアップガイドの入口と Agent Dashboard の入口も表示しない。検索ボタンには `worktree.palette` のショートカットを常に表示する。

### 2.4 使用量メーター設計

サイドバー下端の [SidebarToolbar.tsx#L20](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/chrome/SidebarToolbar.tsx#L20) をラッパー差し替えし、既存バー上部に 1 行のトリガーチップ `UsageMeterChip` を配置する。main / preload は変更せず、既存の `window.api.rateLimits`（[rate-limits-bridge.ts#L11-L42](file:///C:/devs/github.com/hoshimiyacelica/orca/src/preload/api/agent-usage/rate-limits-bridge.ts#L11-L42)）および `useAppStore` の `RateLimitSlice`（[rate-limits.ts#L10-L24](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/store/slices/usage/rate-limits.ts#L10-L24)）からデータを購読する。

#### `RateLimitState` 10 スロットとの対応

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
| `zcode`               | `'zcode'`                     | 既存値があれば表示                                                                                                         |
| `muse`                | `'muse'`                      | 既存値があれば表示                                                                                                         |

未対応プロバイダ（`devin`, `pi`, `hermes`）は main の fetcher および `RateLimitState` スロットが存在しないため対象外とし、既存データが存在するプロバイダのみを描画する。

#### チップ期間フォールバック・並べ替え・更新仕様

- **期間フォールバック（`resolveDisplayedWindow`）**: 利用者が右クリックメニューで選択した期間（`session` または `week`、保存先 `localStorage` `orca.overrides.usageMeter.chipWindow`）がそのエントリに存在しない場合、存在するもう片方の期間を代替表示してチップの空白を防ぐ。
- **並べ替えと永続化**: `@dnd-kit/sortable`（[package.json#L258-L259](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L258-L259)）の `useSortable` とグリップ要素での `Alt+ArrowUp` / `Alt+ArrowDown` キー操作に対応し、順序を `localStorage` `orca.overrides.usageMeter.order` に永続化する。
- **閾値と非アクティブ表示**: 警告 `0.8`（80%）、危険 `0.95`（95%）を `usageMeterLevel` で判定する（上流の 80%/90% 関数は変更しない）。同一プロバイダに複数アカウントがあり `active === false` の行は `opacity-50` で表示する。
- **再描画・再取得**: 30 秒ごとの tick（`USAGE_METER_TICK_MS = 30_000`）および [useResetCountdownClock.ts#L18-L42](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/status-bar/usage/useResetCountdownClock.ts#L18-L42) でカウントダウン表示を更新し、`document.visibilityState === 'visible'` かつ前回取得から 300 秒経過時に `refreshRateLimits()` を呼ぶ。ポップオーバーを開いた際は `refreshRateLimits()` に加えて `fetchInactiveClaudeAccountUsage()` と `fetchInactiveCodexAccountUsage()` を呼ぶ。
- **ポップオーバーと右クリックメニュー**: `PopoverContent side="top" align="start"` で最大 4 行分の高さとし、幅は `--radix-popover-trigger-width` に合わせる。プログレスバーは高さ `3px`、track `bg-foreground/10` とする。右クリック `ContextMenu` でチップ表示期間の切替と「プロバイダーの設定」（[usage-provider-settings-target.ts#L4-L29](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/status-bar/usage/usage-provider-settings-target.ts#L4-L29) 経由で `openSettingsTarget` 呼び出し）を提供する。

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
export const USAGE_METER_IDLE_OPACITY = 0.5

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
    | 'zcode'
    | 'muse'
  >
): ProviderRateLimits['provider']

export function resolveDisplayedWindow(
  windows: readonly UsageMeterWindow[],
  preferred: UsageMeterWindowKind
): DisplayedWindowResolution | null

export function projectUsageMeterEntries(
  state: RateLimitState,
  names: ManagedAccountDisplayNames | undefined
): UsageMeterEntry[]

export function usageMeterLevel(usedFraction: number): UsageMeterLevel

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

[AiVaultPanel.tsx#L265-L390](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/right-sidebar/ai-vault/panel/AiVaultPanel.tsx#L265-L390) 本体は差し替えず、見出し・件数バー・行部品・仮想高さ定数の 4 ファイル差し替えと要約用ユーティリティ 1 ファイル追加で常設見出しを 2 行、閉じた行を `32px` 1 行に圧縮する。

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
- **開いた状態（`onToggleDetails` によるトグル）**: タイトル（最大 2 行）の下に Markdown 除去済み要約（最大 3 行、`text-muted-foreground`）、メタ情報行（メッセージ数・モデル名・サブエージェント数）、下部操作行（「開く」＋「その他」メニュー）を展開する。検索一致行（`searchHit` あり）では要約の代わりに上流 `AiVaultSearchEvidence` を描画し、`/resume` ピッカー用途（`onPick` 指定時）ではクリック即選択として展開・メニューを抑止する。

---

## 3. Phase 2: 1 行ヘッダ・受信箱＋完了バー・下書き＋単色アイコン付きモデル選択・末尾キュー・右ペイン

### 3.1 パンくずヘッダと中央スレッド表示保持

[AppWorkspaceShell.tsx#L173-L341](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/app-shell/AppWorkspaceShell.tsx#L173-L341) のエクスポート契約を保ったまま、チャット画面モードでは 1 行のタイトルバー（左トグル・`Project / Thread` パンくずピル・`Ctrl+K` ボタン・件数バッジ付きサブエージェント開閉・右トグル）と 3 カラム構造（左受信箱・中央 1 スレッド・右ペイン）を構成する。既存のワークスペース画面はコマンドパレットから開ける状態を維持する。

| 対象ファイル                                                                     | 変更内容                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app-shell/AppWorkspaceShell.tsx`                                                | 1 行ヘッダの描画、OS ウィンドウ操作領域・非ドラッグボタン境界の維持、ドラフト時は `New Chat` 表示                                                                                                                                                                                                                                                      |
| `components/terminal/workbench/TerminalTitlebarTabs.tsx`                         | チャット画面ではタイトルバーへのタブバーポータルを抑止（[TerminalTitlebarTabs.tsx#L66-L118](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/terminal/workbench/TerminalTitlebarTabs.tsx#L66-L118)）                                                                                                                        |
| `components/tab-group/TabGroupPanel.tsx`                                         | 上流に既にある `tabStrip` プロパティ（`'attached' \| 'external'`）でチャット画面では `'external'` を選び、分割グループ内タブ列を非表示化（[TabGroupPanel.tsx#L216-L295](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/tab-group/TabGroupPanel.tsx#L216-L295)）                                                           |
| `components/tab-group/retained-pane/RetainedPaneHost.tsx`                        | チャット専用配置を受け取り、分割グループの矩形ではなく中央列全体にスロットを配置（[RetainedPaneHost.tsx#L98-L141](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/tab-group/retained-pane/RetainedPaneHost.tsx#L98-L141)）                                                                                                 |
| `components/native-chat/pane/routing/StructuredAgentSessionPaneOverlayLayer.tsx` | 表示対象セレクターをグループアクティブ判定から分離し、選択中の 1 スレッドだけを中央へ表示しつつ表示済みスロットを `tab.id` で保持（[StructuredAgentSessionPaneOverlayLayer.tsx#L146-L205](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/pane/routing/StructuredAgentSessionPaneOverlayLayer.tsx#L146-L205)） |

### 3.2 優先度順受信箱＋折りたたみ可能「完了」セクションバー（`CompletedSectionBar`）

左受信箱は上部に `New Chat` ボタンと検索欄を配置し、統合タブ目録（[tab-types.ts#L18-L101](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/workspace-layout/tab-groups/tab-types.ts#L18-L101)）を基礎として [structured-agent-session-status-feed.ts#L1-L52](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/runtime/native-chat/status/structured-agent-session-status-feed.ts#L1-L52) と Activity 状態（[use-agent-pane-threads.ts#L54-L65](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/activity/threads/use-agent-pane-threads.ts#L54-L65)）を重ね合わせる。検索はタイトル・プロジェクト名・ワークスペース名を対象にアクティブ受信箱と完了セクションへ同時適用する。

**優先順位**: `attention`（承認待ち・回答待ち） → `unread`（未読の新着完了応答） → `running`（`working`・子セッション実行中） → `idle`。[ui-spec.md](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/docs/ui-spec.md) §3.2 の表と同じ順とする。状態を判定できない行は `idle` として扱う。同順位内は最新活動時刻の降順、さらに `StructuredThreadAddress` キー順で安定ソートする。

```ts
export type StructuredThreadAddress = Readonly<{
  target: RuntimeClientTarget
  workspaceId: Tab['worktreeId']
  sessionId: AgentSessionStatusSummary['sessionId']
  tabId: Tab['id']
}>

export type ThreadInboxState =
  | Readonly<{ kind: 'attention'; reason: 'approval' | 'question' }>
  | Readonly<{ kind: 'unread' }>
  | Readonly<{ kind: 'running' }>
  | Readonly<{ kind: 'idle' }>

export type ThreadCompletion = Readonly<{
  activity: { kind: 'host'; revision: number } | { kind: 'legacy'; observedAt: number }
}>

export type CompletedSectionBarState = Readonly<{
  persistedExpanded: boolean
  searchQuery: string
  completedCount: number
  matchedCompletedCount: number
}>

export function selectCompletedSectionExpanded(state: CompletedSectionBarState): boolean

export function selectInboxThread(input: { address: StructuredThreadAddress }): Promise<boolean>
```

**`CompletedSectionBar` および完了状態の遷移規則**

1. **永続化と初期値**: `completedSectionExpanded` を端末単位の UI 設定に永続化し、初期値は `false`（折りたたみ）とする。
2. **検索連動の派生展開**: 検索クエリが空でなく完了セクション内に一致項目が 1 件以上ある場合（`searchQuery.trim() !== '' && matchedCompletedCount > 0`）、保存値を書き換えずにセクションを派生展開する。検索クエリをクリアすると保存されていた `persistedExpanded` 状態へ復帰する。
3. **0 件時の常時表示**: 完了件数が `0` の場合でもセクションバー自体は非表示にせず常時表示する（`完了 (0)` として折りたたみ維持・ドロップおよびトグル先を明示）。
4. **完了時の中央スレッド自動進行と Undo**: 中央で開いているアクティブスレッドを「完了にする」操作で完了セクションへ移した場合、受信箱内の次優先スレッド（無ければ新規ドラフト）へ中央表示を自動進行させ、直後に Undo トーストで完了マーク取り消しと元スレッド復帰を可能にする。
5. **自動完了解除**: 完了済みスレッドで新しいユーザー送信・承認／回答要求（`attention`）・実行開始（`running`）・ホスト側の単調活動番号（`revision`）進行を観測した場合、完了マークを自動解除して受信箱の該当優先位置へ戻す。旧ホストでは状態遷移および確認できるテキスト更新で判定する。
6. **選択の競合制御**: `selectInboxThread` は `activateAndRevealWorkspace`（[worktree-activation.ts#L300-L329](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/lib/workspace/activation/worktree-activation.ts#L300-L329)）および `activateStructuredAgentSessionTab`（[structured-agent-session-tab-activation.ts#L31-L73](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/lib/agent-session/structured-agent-session-tab-activation.ts#L31-L73)）へ同一の `target` を渡し、並行切り替え時は最後の選択だけが中央とフォーカスを更新する。

### 3.3 即座に書ける新規ドラフト＋モデル選択と単色アイコン（`ModelProviderIcon.tsx`）

#### ショートカット分岐・ドラフト・送信動作

- **`Mod+N` vs `Mod+Shift+N`**: チャット画面における既定 `Mod+N` は新規チャットドラフト作成へ割り当て、`Mod+Shift+N` およびコマンドパレットからのワークスペース作成（[definitions-core-1.ts#L65-L72](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/keybindings/definitions-core-1.ts#L65-L72)）を残す。Electron 側のショートカット受信（[workspace-shortcut-ipc-bridge.ts#L31-L36](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/hooks/app-commands/workspace-shortcut-ipc-bridge.ts#L31-L36)）に画面分岐を置き、同時発火を防止する。
- **即座に書ける状態**: `New Chat` 起動時は `draftId` 付きの `ThreadDraft` を中央に表示し、初回フレームで本文エディターへフォーカスする。カタログ取得完了を待たずに入力を開始でき、既存エディターの IME・添付・ドラフトストア契約（[native-chat-composer-types.ts#L49-L107](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/composer/native-chat-composer-types.ts#L49-L107)）を共用する。
- **モデル初期値解決順位**: `resolveDraftModel` により **プロジェクト明示既定 → 開く直前のアクティブチャット → 最終使用設定 → 対象プロバイダ既定** の順に利用可能候補を解決する。モデルが無効な場合は次候補へフォールバックし、推論レベルだけが不適合な場合は同一モデルでレベル指定を省略する。カタログ遅延応答が利用者の明示選択を上書きしない。
- **フォアグラウンド送信とバックグラウンド投入（`Mod+Enter`）**: 送信ごとに `requestId` と入力スナップショットを固定し、`mode: 'foreground'` は `activate: true`（[structured-agent-session-launch.ts#L172-L240](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/lib/agent-session/launch/structured-agent-session-launch.ts#L172-L240)）で即座にセッションを開く。ドラフト上の `Mod+Enter`（`mode: 'background'`）は `activate: false` で投入して受信箱の `running` へ送りつつ、中央には同一ターゲットの新しい空ドラフトを残す。既存チャット上の送信キーとキュー操作（[use-native-chat-composer-keydown.ts#L72-L190](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/composer/editor/use-native-chat-composer-keydown.ts#L72-L190)）は従来どおり維持する。
- **推論レベル保持と `Shift+Tab`**: [NativeChatSessionOptionPickers.tsx#L218-L236](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPickers.tsx#L218-L236) を拡張し、推論レベル変更時もモデル選択ポップオーバーを閉じない（`Esc` または外クリックで閉じた際に起点へフォーカス復帰）。キーボードでの `Shift+Tab` による推論レベル循環切替に対応する。

```ts
export type DraftModelSelection =
  | { kind: 'provider-default'; agent: TuiAgent }
  | { kind: 'model'; agent: TuiAgent; modelId: string; effort?: string }

export type ThreadDraftTarget =
  | { kind: 'unselected' }
  | { kind: 'workspace'; target: RuntimeClientTarget; workspaceId: string }

export type ThreadDraft = Readonly<{
  id: string
  target: ThreadDraftTarget
  selection: DraftModelSelection
  input: NativeChatComposerDraft
}>

export function resolveDraftModel(input: {
  projectDefault?: DraftModelSelection
  activeChat?: DraftModelSelection
  lastUsed?: DraftModelSelection
  providerDefault: DraftModelSelection
  isAvailable: (selection: DraftModelSelection) => boolean
}): DraftModelSelection

export function sendThreadDraft(input: {
  draft: ThreadDraft & { target: Extract<ThreadDraftTarget, { kind: 'workspace' }> }
  mode: 'foreground' | 'background'
  requestId: StructuredAgentLaunchOptions['requestId']
}): Promise<StructuredAgentLaunchResult>
```

#### モデル名横の単色プロバイダ／モデルアイコン設計（`ModelProviderIcon.tsx`）

上流ソース調査で確認されたアイコン実装のギャップを解消し、モデル選択 UI と使用量メーターで統一された `currentColor` 単色グリフを提供する。

**一次コードで確認済みのギャップ**

- [NativeChatSessionOptionPickers.tsx#L1-L33](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/session/options/controls/NativeChatSessionOptionPickers.tsx#L1-L33) は `lucide-react` の `ChevronDown` と `SlidersHorizontal` のみを import し、プロバイダ／エージェントアイコンを持たない。同様に [NativeChatModelCombobox.tsx#L1-L28](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/session/options/controls/NativeChatModelCombobox.tsx#L1-L28) も `Check` のみでモデルアイコンを描画しない。
- [ClaudeIcon](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/status-bar/accounts/provider-icons.tsx#L77-L99) は `fill="#D97757"` の固定色であり、タイポグラフィの `A\` マークは上流に存在しない。
- Gemini エージェントは上流で廃止され（[bot-retired-agents.ts#L4-L8](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/bots/bot-retired-agents.ts#L4-L8)、後継は `antigravity`）、`provider-icons.tsx` と [AgentIcon.tsx#L16-L96](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/agent/icons/AgentIcon.tsx#L16-L96) には Gemini 用のアイコンがない。Antigravity などで Gemini 系モデルを選んだときのモデルアイコンは、`ModelProviderIcon` 側で新たに用意する。
- `grok`, `cursor`, `antigravity`, `kimi`, `muse`, `zcode` は専用 SVG がなく [agent-favicon-assets.ts#L35-L68](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/agent/icons/agent-favicon-assets.ts#L35-L68) の PNG 画像で描画される（`currentColor` に追従しない）。
- 一方で [OpenAIIcon](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/status-bar/accounts/provider-icons.tsx#L4-L24)、[PiIcon](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/agent/icons/agent-icon-glyphs.tsx#L4-L28)、[OpenCodeIcon](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/agent/icons/agent-icon-glyphs.tsx#L138-L165) は既に `fill="currentColor"` の単色 SVG として実装されている。

**型・解決関数・コンポーネント契約（`overrides/renderer/src/components/icons/ModelProviderIcon.tsx`）**

`resolveModelVendorGlyph` はモデルファミリ接頭辞を最優先で判定し（例: `claude-*`・`anthropic/*` → `'anthropic'`、`gpt-*`・`o1*`・`o3*`・`o4*`・`codex-*` → `'openai'`、`gemini-*` → `'gemini'`、`grok-*` → `'xai'`、`deepseek-*` → `'deepseek'`、`kimi-*` → `'kimi'`、`minimax-*` → `'minimax'`）、汎用または `provider-default` 選択時は `agent` 識別子へフォールバックする。`'anthropic'` は新規作成した単色タイポグラフィ **`A\`** SVG へ対応付ける。

```ts
import type { TuiAgent } from '@shared/agent-launch/catalog/tui-agent'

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
  agent: TuiAgent,
  modelId?: string | null
): ModelVendorGlyphId

export type ProviderMonochromeIconProps = Readonly<{
  glyph: ModelVendorGlyphId
  size?: 14 | 16
  className?: string
}>

export function ProviderMonochromeIcon(props: ProviderMonochromeIconProps): React.JSX.Element
```

**適用箇所**

- コンポーザーフッターのモデル選択トリガ（`size={14}`）
- `NativeChatSessionOptionPickers.tsx` / `NativeChatModelCombobox.tsx` のポップオーバー全行（お気に入りセクション・横断検索結果・プロバイダ別一覧のすべて）
- `UsageMeterChip.tsx`（`size={14}`）および `UsageMeterPanel.tsx` の各プロバイダ行（`size={16}`）

### 3.4 会話末尾の送信待ちキューと一時停止状態

[NativeChatStructuredSession.tsx#L328-L336](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/NativeChatStructuredSession.tsx#L328-L336) ではキュー領域がコンポーザー直前に独立配置されているが、親の [NativeChatMessageList.tsx#L365-L426](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/NativeChatMessageList.tsx#L365-L426) に `renderQueueTail` を追加し、`NativeChatWaitingTranscriptItems` 直後の同一 `NativeChatTranscriptColumn` 末尾へ統合する（子履歴ビューには渡さない）。

- **同一スクロール列と末尾追従**: `NativeChatQueuedMessageList.tsx`（[NativeChatQueuedMessageList.tsx#L185-L270](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/queue/NativeChatQueuedMessageList.tsx#L185-L270)）の内側スクロールと折りたたみ・高さ上限を外し、通常メッセージと同幅の行として描画する。会話列（[NativeChatMessageList.tsx#L401-L419](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/NativeChatMessageList.tsx#L401-L419)）の `contentRef` の高さ変化は `use-native-chat-transcript-resize.ts` が監視しているため、キュー行を同じ列の中に置いて高さ変化をこの監視に含め、末尾追従中の読者だけを末尾へ保ち、過去行を閲覧中の読者にはアンカーを維持する（[use-native-chat-transcript-window.ts#L206-L251](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/viewport/virtualization/use-native-chat-transcript-window.ts#L206-L251)）。
- **行操作と重複防止**: 各カードのキーに `messageId` を用い、実送信の `submission.queuedMessageId`（[structured-agent-session-queued-cards.ts#L112-L191](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/agent-session/view/structured-agent-session-queued-cards.ts#L112-L191)）が見えた描画更新で待機行から通常行へ切り替える。hover・行内フォーカス時に `Steer` / `編集` / `取消` を表示し、コンテキストメニューからも操作できる。
- **一時停止状態と再開導線**: [queued-message-pause.ts#L10-L60](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/native-chat/agent-session-journal/queued-messages/queued-message-pause.ts#L10-L60) が導出する停止理由（`stopped`, `failed`, `cleared`, `restarted`）および配信上限到達を観測した際は、末尾キューヘッダに **`送信待ちを一時停止中 · <理由>`** を表示し、「再開（`onResume`）」および「すべて削除（`onClearAll`）」導線を提供する。上流のキューヘッダ（[NativeChatQueueHeader.tsx#L8-L108](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/queue/NativeChatQueueHeader.tsx#L8-L108)）は `Paused` / `Queued` の表示と `Clear all`・`Resume` ボタンを持つが、停止理由は表示しないため、理由の表示を追加する。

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

### 3.5 親チャット横に開く統合右ペイン

現在の [native-chat-open-subagent.ts#L1-L174](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/subagents/native-chat-open-subagent.ts#L1-L174) と [NativeChatSubagentTranscripts.tsx#L70-L217](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/subagents/NativeChatSubagentTranscripts.tsx#L70-L217) は、サブエージェントを親チャットの上に重ねるシートとして開く。親チャットはマウントされたまま残るが、シートを開いている間は [NativeChatSubagentSheetLayer.tsx#L129-L170](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/subagents/NativeChatSubagentSheetLayer.tsx#L129-L170) が親チャットの内容全体を `inert` にするため、親の会話・下書き・承認カードを操作できない。このシート表示を廃止し、親チャットを中央で操作できる状態に保ったまま、右ペインへサブエージェント・差分・端末を集約する。

- **Shell 右ペイン配置**: [RightSidebar.tsx#L170-L186](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/right-sidebar/RightSidebar.tsx#L170-L186) の幅制御を流用した `ThreadRightPaneHost` を配置する。開閉状態・幅は Shell 側で管理し、タブ種別（`subagent` / `diff` / `terminal`）と各タブ選択対象はスレッド単位で保持する。初期状態は閉とし、ウィンドウ幅 `1080px` 未満の狭い画面では中央幅を確保するため非モーダルのオーバーレイ表示へ切り替える。
- **親コンポーザーとスクロールの保護**: 親側の `NativeChatMessageList` へは `subagentView` の `agentId: null` を渡す。`NativeChatStructuredSession.tsx` はサブエージェントの状態を `useStructuredNativeChatSubagents` から受け取り（[NativeChatStructuredSession.tsx#L147-L149](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/NativeChatStructuredSession.tsx#L147-L149)）、会話全体を `NativeChatSubagentSheetLayer` で包んでいる（[NativeChatStructuredSession.tsx#L236-L354](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/NativeChatStructuredSession.tsx#L236-L354)）ため、この包みを外して `inert` を適用しない。`useStructuredNativeChatSubagents`（[use-structured-native-chat-subagents.tsx#L16-L113](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/native-chat/subagents/use-structured-native-chat-subagents.tsx#L16-L113)）はシート用に `layer`・`promptSlot`・`chip`・`dock`・`pairedAsks` を返すので、子詳細はこれらを右ペインへポータル描画し、開閉時の横幅変化のみを親リストのスクロールアンカー再計測へ通知する。
- **画面外サブエージェント実行中浮動チップ**: 親スレッド内で実行中のサブエージェント行がスクロールによりビューポート外へ出た場合、`IntersectionObserver` で可視状態を監視し、右ペインが閉じているか別項目を開いている間だけ親画面隅に「サブエージェント実行中」浮動チップを表示してワンクリックで該当サブエージェントを右ペインへ開けるようにする。
- **Diff と Terminal の統合**: [open-uncommitted-entry.ts#L6-L44](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/right-sidebar/source-control/listing/open-uncommitted-entry.ts#L6-L44) は右ペインの `diff` タブへ選択を送り、[runtime-git-diff-client.ts#L44-L71](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/runtime/source-control/git/runtime-git-diff-client.ts#L44-L71) で読み取り専用プレビューを表示する。端末は [TerminalLegacyTerminalPanes.tsx#L75-L108](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/terminal/workbench/TerminalLegacyTerminalPanes.tsx#L75-L108) および [TerminalOverlaySlot.tsx#L58-L118](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/terminal-pane/mounting/TerminalOverlaySlot.tsx#L58-L118) の配置ターゲットに右ペインスロットを追加し、単一 PTY マウントを破壊せずに移動する。

```ts
export type ThreadRightPaneTab =
  | { kind: 'subagent'; selection: NativeChatOpenSubagent | null }
  | {
      kind: 'diff'
      selection: {
        path: string
        staged: boolean
        oldPath?: string
        compareAgainstHead?: boolean
      } | null
    }
  | { kind: 'terminal'; selection: { terminalTabId: string; paneKey: string } | null }

export type ThreadRightPaneState = Readonly<{
  open: boolean
  width: number
  overlayBelowPx: 1080
  tab: ThreadRightPaneTab
}>

export function openThreadSubagent(input: {
  address: StructuredThreadAddress
  paneKey: string
  agentId: string
  trigger: HTMLElement | null
}): void
```

### 3.6 プロジェクト別表示と表示の切り替え

受信箱（§3.2）とプロジェクト別表示は、同じチャットの行の配列から作る。行の配列を作る処理は 1 つだけとし、受信箱は優先順に並べ、プロジェクト別表示はプロジェクトごとにまとめる。2 つの表示が別々に行を作ると、状態の判定や検索の対象が食い違うためである。

```ts
export type SidebarChatView = 'inbox' | 'projects'

export type SidebarProjectKey = Readonly<{
  hostId: ExecutionHostId
  repoId: Repo['id']
}>

export type SidebarChatRow = Readonly<{
  key: string
  address: StructuredThreadAddress
  title: string
  state: ThreadInboxState
  lastActivityAt: number
  project: SidebarProjectKey | null
}>

export type SidebarProject = Readonly<{
  key: SidebarProjectKey
  repo: Repo
}>

export type SidebarProjectGroup = Readonly<{
  key: SidebarProjectKey
  id: string
  repo: Repo
  rows: readonly SidebarChatRow[]
  collapsedState: Extract<ThreadInboxState, { kind: 'attention' } | { kind: 'running' }> | null
}>

export type SidebarProjectGroups = Readonly<{
  projects: readonly SidebarProjectGroup[]
  unassigned: readonly SidebarChatRow[]
}>

export function buildSidebarChatRows(
  sources: readonly SidebarChatRowSource[]
): readonly SidebarChatRow[]

export function orderInboxRows(rows: readonly SidebarChatRow[]): readonly SidebarChatRow[]

export function groupRowsByProject(input: {
  rows: readonly SidebarChatRow[]
  projects: readonly SidebarProject[]
}): SidebarProjectGroups
```

1. **行の作成**: `buildSidebarChatRows` は §3.2 の入力から行を作る。チャットの一覧は統合タブ目録の構造化セッションのタブ（`getStructuredAgentSessionTabs`）とし、状態・未読・最新活動時刻は Activity のスレッド（`useAllAgentPaneThreads`）から `chatPaneKey(sessionId)` で引く。構造化セッションの状態フィードは `agentStatusByPaneKey` を通して Activity のスレッドに入る。子セッションは `classifyChildAgents` で除く。`project` は、行のワークスペースが属するリポジトリとそのホストの組とする。所属を解決できない行は `project: null` とし、`unassigned` に入れてプロジェクト別表示の末尾の「その他」の下に置く。`folder:` のワークスペースは `Repo` を持たないため、現在は「その他」に入る。
2. **純粋関数の分離**: `orderInboxRows` と `groupRowsByProject` は副作用を持たない関数とし、`overrides/renderer/src/components/sidebar-chats/sidebar-chat-rows.ts` に置く。`groupRowsByProject` はプロジェクトの順序を `projects` の並び（上流の `repos` の順から非表示のプロジェクトを除いたもの）、各プロジェクトの行を `lastActivityAt` の降順（同値は `StructuredThreadAddress` キー順）で決める。チャットのないリポジトリも空の `rows` で返す。
3. **表示の状態**: 選んだ表示、プロジェクトの開閉、プロジェクトごとの追加表示の件数は次の型で持つ。表示と開閉は `localStorage` の `orca.overrides.sidebarChats.view` と `orca.overrides.sidebarChats.collapsed` に保存し、追加表示の件数は保存しない。`localStorage` の読み書きは、使用量メーターの [use-usage-meter.ts](file:///C:/devs/github.com/hoshimiyacelica/orca/overrides/renderer/src/components/usage-meter/use-usage-meter.ts#L12-L40) にある `readStored` / `writeStored` / `usePersistedState` を共通の `overrides/renderer/src/lib/local-preference.ts` へ移して両方から使う。

```ts
export type SidebarProjectsViewState = Readonly<{
  view: SidebarChatView
  collapsed: ReadonlySet<string>
  extraPages: ReadonlyMap<string, number>
}>

export const SIDEBAR_PROJECT_THREAD_PAGE_SIZE = 5
```

4. **上流の状態との関係**: 上流の `sidebarBody`（[ui-slice-contract-preferences.ts#L36](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/store/slices/ui/ui-slice-contract-preferences.ts#L36)）は保存されず、ワークスペースの表示（[worktree-activation.ts#L134](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/lib/workspace/activation/worktree-activation.ts#L134)）でも書き換わる。そのため `SidebarChatView` は `sidebarBody` に対応させず、`overrides/` 側の保存値だけで決める。上流の `SidebarHeader.tsx` のベルのボタン（[SidebarHeader.tsx#L136](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/chrome/SidebarHeader.tsx#L136)）は、`チャット` の一覧を表示している間は `SidebarChatView` を切り替える。
5. **部品の構成**: `overrides/renderer/src/components/sidebar-chats/` に `SidebarProjectsView.tsx`（見出し行と一覧）、`SidebarProjectRow.tsx`（プロジェクトの行）、`SidebarChatRow.tsx`（チャットの行、受信箱と共用）、`ProjectGlyph.tsx`（プロジェクトアイコン）を置く。行の高さと字下げは `28px` と `32px` の定数として `sidebar-chat-row-styles.ts` に置き、受信箱も同じ定数を使う。
6. **差し込み位置**: 受信箱とプロジェクト別表示を上流の `WorktreeList`（[index.tsx#L280-L289](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/index.tsx#L280-L289)）の位置に表示する。上流の `worktree-list/listing/WorktreeList.tsx` と `chrome/SidebarHeader.tsx` を同名で差し替え、`index.tsx` は差し替えない。

### 3.7 プロジェクトの編集（名前とアイコン）

上流の `Repo` はすでに `displayName`、`repoIcon`、`badgeColor` を持つ（[repo-types.ts#L44-L49](file:///C:/devs/github.com/hoshimiyacelica/orca/src/shared/repository/repo-types.ts#L44-L49)）。保存は上流の `updateRepo`（[repo-update.ts#L113-L160](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/store/repos/repo-update.ts#L113-L160)）を使い、ローカルのリポジトリは `window.api.repos.update`、リモートホストのリポジトリは `repo.update` の RPC で保存する。保存形式は変えず、新しい永続データは作らない。

Synara の `ProjectAppearance`（[projectAppearance.ts#L400-L402](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/lib/projectAppearance.ts#L400-L402)）と上流の値は次のように対応させる。

| Synara の値                     | 上流の値                                                          |
| ------------------------------- | ----------------------------------------------------------------- |
| `{ kind: 'icon', icon, color }` | `repoIcon: { type: 'lucide', name }` と `badgeColor`              |
| `{ kind: 'icon', color: null }` | `badgeColor: '#737373'`（`REPO_COLORS` の先頭、無彩色）           |
| `{ kind: 'emoji', emoji }`      | `repoIcon: { type: 'emoji', emoji }`（`badgeColor` は変更しない） |
| ローカル名の空欄                | `displayName` をフォルダー名（`path` の末尾の名前）に戻す         |

```ts
export type ProjectEditDraft = Readonly<{
  displayName: string
  icon: Extract<RepoIcon, { type: 'lucide' } | { type: 'emoji' }> | Readonly<{ type: 'keep' }>
  badgeColor: (typeof REPO_COLORS)[number]
}>

export type ProjectIconOption = Readonly<{
  name: string
  label: string
  keywords: string
  icon: LucideIcon
}>

export function toRepoUpdate(repo: Repo, draft: ProjectEditDraft): RepoUpdate
```

1. **画像と頭文字のアイコン**: 上流で設定した `image` と `letters` のアイコンは、ダイアログでは `{ type: 'keep' }` として保持し、保存しても変更しない。
2. **アイコンの候補**: 上流の [repo-icon.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/repo/repo-icon.tsx#L33-L134) を `overrides/` で同名に差し替え、`getRepoLucideIconOptions` の候補を Synara の 48 種に対応する lucide アイコンへ広げる。上流の 20 種の `name` はすべて残す。`getRepoLucideIcon` は候補にない名前をフォルダーとして描くため、候補を広げないと新しいアイコンが表示されない。各候補には Synara と同じ検索用キーワードを持たせる。
3. **絵文字の候補**: Synara の [projectEmoji.ts](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/lib/projectEmoji.ts) を `overrides/renderer/src/components/project-edit/project-emoji-options.ts` に移す。Synara は MIT ライセンスのため、ファイルの著作権表示を保持する。
4. **部品の構成**: `overrides/renderer/src/components/project-edit/` に `EditProjectDialog.tsx`、`ProjectAppearancePicker.tsx`、`project-edit-draft.ts`（`toRepoUpdate` と検索の一致判定）を置く。ダイアログは `components/ui` の `Dialog`、`Popover`、`Input`、`Button` を使う。格子の矢印キー操作は Synara の [radioGridKeyboard.ts](file:///C:/devs/github.com/Emanuele-web04/synara/apps/web/src/lib/radioGridKeyboard.ts) と同じ動作を `project-edit/radio-grid-keyboard.ts` に置く。
5. **メニューへの追加**: 上流の [RepoHeaderProjectActionsMenuContent.tsx](file:///C:/devs/github.com/hoshimiyacelica/orca/src/renderer/src/components/sidebar/worktree-list/rows/RepoHeaderProjectActionsMenuContent.tsx#L89-L98) を同名で差し替え、「Change Project Icon」の項目を「プロジェクトを編集…」に置き換える。§3.6 のプロジェクトの行も同じメニュー内容を使う。

---

## 4. Phase 3 と関連トラック

### 4.1 `src/main/acp/acp-dialects/` のプロバイダ別連携課題

`src/main/acp/acp-dialects/` が扱うのは ACP 接続プロバイダのみであり（[acp-launch-registry.ts#L172-L192](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/launch/acp-launch-registry.ts#L172-L192)）、Claude（`src/main/claude/`）・Codex（`src/main/codex/structured/`）・Pi（`src/main/pi/`）はそれぞれ独立した構造化アダプターを持つ（[structured-agent-runtime-metadata.ts#L161-L207](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/runtime/agent-session/installation/structured-agent-runtime-metadata.ts#L161-L207)）。

**サブエージェントイベント粒度と直接 Steer の現状ギャップ**

| 接続先                        | 確認済み観測粒度                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 直接 `Steer` の現状と Phase 3 方針                                                                                                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenCode / OpenCode2          | `OPENCODE_CHILD_SESSION_CAPABILITY` により状態・親子・逐次本文・思考・ツール行を取得（[opencode-child-sessions.ts#L11-L103](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/acp-dialects/opencode-child-sessions.ts#L11-L103)）                                                                                                                                                                                                                                                                                                                              | 停止のみ接続済み（[acp-structured-child-stop.ts#L94-L124](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/turns/acp-structured-child-stop.ts#L94-L124)）。ACP 子入力能力を確認できた場合のみ有効化 |
| Grok                          | spawn・progress・finished とツール由来結果を取得、逐次本文・ツール中継は未接続（[grok-subagents.ts#L92-L183](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/acp-dialects/grok-subagents.ts#L92-L183)）                                                                                                                                                                                                                                                                                                                                                      | 停止は `grok-subagent-stop.ts` で接続済み。`AcpChildSessionReport` への逐次正規化を追加後、子入力 API 有無を実機確認                                                                                            |
| Antigravity                   | 親自発ターン再開・失敗通知のみ、ACP 子の識別・本文は未接続（[antigravity-dialect.ts#L275-L336](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/acp/acp-dialects/antigravity-dialect.ts#L275-L336)）                                                                                                                                                                                                                                                                                                                                                              | 実機 ACP 通知を採取し `AcpChildSessionReport` へ正規化。子入力 API は未確認                                                                                                                                     |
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
- **個人固有訳（ビルド時 JSON キーマージ層）**: 個人カスタム項目（`Ctrl+K` ページ遷移項目や個人用語調整）だけを `overrides/i18n/ja.overrides.json` にキー単位の差分 JSON として保持し、ビルド／プラグイン層で `locales/ja.json` 読み込み時にキー単位マージする。

### 4.3 補助プロセスの Rust 軽量化トラック

セッション履歴インデックス構築を担当する `session-scanner`（[session-scanner-service-spawn.ts#L58-L74](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/ai-vault/scan-service/session-scanner-service-spawn.ts#L58-L74)）およびファイル監視を担う `@parcel/watcher`（[package.json#L242](file:///C:/devs/github.com/hoshimiyacelica/orca/package.json#L242)、[parcel-watcher-process-entry.ts](file:///C:/devs/github.com/hoshimiyacelica/orca/src/main/ipc/filesystem/watcher-process/parcel-watcher-process-entry.ts)）は独立した補助プロセス境界で動作している。これらを Rust 製バイナリへ差し替える軽量化作業は、Phase 0〜2 の基盤および UI 変更が安定した後に別トラックとして切り出し、Phase 0〜2 のリリースや上流追従サイクルと結合させない。

---

## 5. 未確認事項と実機検証項目

| Phase   | 未確認項目                                          | 実機検証手順・確認基準                                                                                                                                                                                                           |
| ------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0 | dev（`bundledDev`）での差し替え                     | 本番ビルド（`build:electron-vite`）では、`@/` と相対 import の双方で差し替えが効くことを `v1.4.287` で確認済み。`pnpm dev` でも差し替えが効くか、dev 実行中に override を追加・削除したときに再読み込みされるかは未確認          |
| Phase 0 | `build:win` 署名なし動作と `--dir` フォールバック   | 署名用環境変数なしで `pnpm run build:win` を試行し、NSIS インストーラー生成が失敗する場合は `electron-builder --config config/electron-builder.config.cjs --win --dir` で実行可能出力を確認する                                  |
| Phase 1 | リンクのない上流コードの記述                        | 本書の `file:///` リンクは `v1.4.287` で検査済みだが、リンクを付けていない記述（`components/ui` 差し替え表の各ファイルの固定色や影の値など）は `v1.4.287` で照合していない。各ファイルを差し替える前に上流の現行コードと照合する |
| Phase 1 | Tailwind v4 `@source` 検出範囲                      | `overrides/renderer/src` 配下のみに書かれたユーティリティクラスが生成 CSS に含まれるかを実ビルド出力で確認する                                                                                                                   |
| Phase 1 | 端末配色追従設定時のトークン優先順位                | `.native-chat-appearance` の `--chat-source-*` が有効な設定で `charcoal-tokens.css` の面色が適用されるか実機確認する                                                                                                             |
| Phase 1 | 古いキーバインドプロファイルでの `Ctrl+K`           | 既存プロファイル環境で `Ctrl+K` が `worktree.palette` と `terminal.clear` のどちらに割り当たるか確認する                                                                                                                         |
| Phase 1 | アカウント切替・ログアウト時の使用量 push 通知      | アカウント切替・サインアウト・期限切れ発生時に `rateLimits:update` の push が発火し、`UsageMeterChip` / `UsageMeterPanel` が即座に更新されるか確認する                                                                           |
| Phase 1 | Antigravity の実ウィンドウ表示値と OpenCode Go 対応 | 実機 `RateLimitState` の `antigravity.buckets` における `group` 名（`Gemini ` プレフィックス有無）および `opencodeGo` の実表示値を確認する                                                                                       |
| Phase 2 | プロバイダカタログ初回取得時間とリモート添付転送    | 各配布版プロバイダでのドラフト開始時カタログ取得遅延と、リモートホスト向け添付ファイル転送の成否を実機で確認する                                                                                                                 |
| Phase 2 | 単色 `A\` SVG の 14px 視認性                        | `ModelProviderIcon` の `A\` グリフを `size={14}` でモデルピッカー全行・フッタートリガ・使用量チップへ描画し、高 DPI / 標準 DPI で文字潰れがないか目視確認する                                                                    |
| Phase 2 | 右ペイン移動時の端末 xterm 再フィット・出力保持     | `TerminalLegacyTerminalPanes` / `TerminalOverlaySlot` で右ペインへ端末スロットを移動した際、文字サイズ再計算・フォーカス・既存出力が維持されるか確認する                                                                         |
| Phase 2 | 旧ホスト再接続時の同一テキスト再送識別              | 旧ホスト環境で再接続中に完了した同一テキスト応答の活動判定が誤解除を起こさないか確認する                                                                                                                                         |
| Phase 3 | 各配布版の子通知粒度と直接 `Steer` 受理             | Codex 子 thread への `turn/steer`、Claude SDK・OpenCode・Grok・Antigravity・Pi 管理拡張それぞれで子セッション宛て入力と逐次イベントが受理されるか実機検証する                                                                    |
