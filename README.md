# GDバトルロワイヤル

[ゲームを遊ぶ](https://gd-battle-royale.validowl32.chatgpt.site/)

就活のグループディスカッションを題材にしたスロットゲームです。15回の発言と人事質問に挑み、内定を目指します。戦績はブラウザに保存されます。

## 起動と公開

ダウンロード後は `index.html` をブラウザで開くと遊べます。音声や画像もファイルに含まれています。

GitHub Pages で公開する場合は、このフォルダの中身をリポジトリ直下に置き、Settings → Pages → Deploy from a branch で `main` と `/ (root)` を選択して保存します。共有リンクは公開先のURLから自動で生成されます。

## 編集

- `src/game.js` にゲーム進行、お題、人事コメント、共有処理があります。
- `src/template.html` と `src/style.css` で画面構成と演出を編集できます。
- `src/assets/` に画像、`src/sound/` に音声、`src/*.license` に素材のライセンスを収録しています。

Python 3.10 以上の環境で、リポジトリ直下から以下を実行します。

```sh
python -m pip install -r requirements.txt
python build.py
```

生成された `index.html` と編集したファイルを一緒にコミットしてください。ビルド時に `index.html` は上書きされます。
