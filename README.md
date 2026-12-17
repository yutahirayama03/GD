# GDバトルロワイヤル

[ゲームを遊ぶ](https://gd.gdbattle.workers.dev/)

就活のグループディスカッションを題材にしたスロットゲームです。15回の発言と人事質問に挑み、内定を目指します。戦績はブラウザに保存されます。

[スマホ版の操作と画面比較](docs/mobile-ux.md) ・ [回帰テストとテンポの計測手順](tests/README.md)

ホームの「発言する」で最初の発言が始まります。2〜14回目の回転中に「次を予約」を押すと、次の1回だけ自動で進みます。読み返すときは画面上のお題から「議事録」を開いてください。

## 起動と公開

Webで公開するのは `index.html` と `src/` フォルダです。`index.html` は画像・音声・フォントを `src/` から別ファイルとして読み込むので、初回の読み込みが軽くなっています。

オフラインで遊ぶ場合は、`GD-Battle-Royale.html` をダウンロードしてブラウザで開いてください。音声や画像もすべて1ファイルに含まれています。

GitHub Pages で公開する場合は、このフォルダの中身をリポジトリ直下に置き、Settings → Pages → Deploy from a branch で `main` と `/ (root)` を選択して保存します。共有リンクは公開先のURLから自動で生成されます。

## デプロイ（Cloudflare Workers）

`main` にマージすると、Cloudflare Workers Builds が `npx wrangler deploy` でリポジトリ直下を静的アセットとして公開します（設定は `wrangler.jsonc`）。`.assetsignore` に書いたファイル（ソースフォントや編集用ソースなど）はアップロードされません。

## 編集

- `src/game.js` にゲーム進行、お題、人事コメント、共有処理があります。
- `src/template.html` と `src/style.css` で画面構成と共通の演出を編集できます。
- `src/mobile.css` はホーム・発言・議事録、`src/events.css` は全員投票・人事質問、`src/finale.css` は内定・結果を担当します。
- `src/assets/` に画像、`src/sound/` に音声、`src/*.license` に素材のライセンスを収録しています。

Python 3.10 以上の環境で、リポジトリ直下から以下を実行します。

```sh
python -m pip install -r requirements.txt
python build.py
```

生成された `index.html`・`GD-Battle-Royale.html`・`src/fonts/` と、編集したファイルを一緒にコミットしてください。ビルド時にこれらは上書きされます。
