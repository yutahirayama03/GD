# スマホ版の回帰テスト

Python 3.10 以上の仮想環境で、リポジトリ直下から実行します。

```sh
python -m pip install -r requirements.txt playwright
python -m playwright install chromium
python build.py
python tests/mobile.py
```

システムの Chromium を使う場合、ブラウザのインストールは省略できます。必要なら環境変数 `CHROMIUM_BIN` に実行ファイルのパスを設定します。

WebKit でも確認する場合は `python -m playwright install webkit` の後に `python tests/mobile.py --browser webkit` を実行します。

ブラウザのタッチ操作とモバイル画面を使い、予約・取消、オフライン版（単一 HTML のみを読み込み）、15発言、全員投票（なし／2回、最終発言直後を含む）、人事質問（4問／6問）、入社先の選び直し、敗退と再戦を確認します。投票の終了境界と連打上限はテスト内で直接入力します。乱数と投票発生箇所はテスト環境だけで固定しています。戦績は一時的なブラウザ環境に保存し、ランキング通信は失敗を模擬します。実機のタップ感、音声、表示速度は別途確認してください。

## テンポの測定

```sh
python tests/timing.py
python tests/timing.py --browser webkit
```

通常の動きで卓 #3036 を使います。各周は14発言で区切り、初手・合意・覚醒を分けて2周で通常発言を20回測定します。さらに第2発言で次を予約し、自動進行の時刻を測ります。開始クリックを起点に、回転の要素が作られた時刻、回答の確定、次の受付または回転開始をミリ秒で表示します。描画完了と端末のタッチ遅延は含みません。計測時は他のテストと同時に実行すると値がぶれることがあります。

[画面と実測値、実機での確認項目](../docs/mobile-ux.md)
