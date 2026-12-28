# マッターホルン大滑降

標高4,478mのマッターホルン山頂から、麓の街ツェルマットまでスキーで滑り降りる3Dブラウザゲーム。転んだら終わり。

公開URL: https://techgymjp.github.io/matterhorn/

- 地形はスイス連邦地形局の実測標高データ。滑走コースの上だけ、滑れるように均しています。
- ツェルマットの建物・通り・川の配置は OpenStreetMap / Overture Maps の実データ。建物の外観は生成したものです。
- シュヴァルツゼーやツムット川などは実在の位置。遊びのために加えた湖と川もあります。
- 滑るたびに季節(冬・春・夏・秋)、時刻(朝焼け・朝・昼・夕焼け・月夜)、天候(晴れ・曇り・雪・霧・雲海)が変わります。`?scene=winter,night,clear` のように固定もできます。
- BGM はアルプホルンが主役。ツェルマットの街に入るとシュヴィーツァーエルゲリの曲に変わります。どちらも自作の旋律を合成したものです。
- 20言語対応。スマホでは自動で軽量設定になります(PC で確認するには `?lite` を付ける)。

## 動かす

ビルド不要の静的サイトです。

```bash
python3 -m http.server 8000
```

## 構成

| ファイル | 内容 |
| --- | --- |
| `js/world.js` | 地形・コース・水面・ジャンプ台・障害物の計算 |
| `js/view.js` | Three.js による描画 |
| `js/game.js` | 物理・入力・進行・画面 |
| `js/skier.js` | スキーヤーの体と動き |
| `js/hut.js` | ヘルンリヒュッテの建物 |
| `js/landmarks.js` | 礼拝堂・山頂の十字架・観客 |
| `js/scene.js` | 季節・時刻・天候の組み合わせ |
| `js/audio.js` | 効果音の生成とBGMの再生 |
| `js/i18n.js` | 20言語のテキスト |
| `js/ads.js` | 広告(Android アプリのときだけ動く) |
| `fonts/` | 画面で使う文字だけのフォント。`tools/build_fonts.py` の生成物 |
| `scripts/build-web.js` | アプリに入れるファイルを `www/` にまとめる |
| `android/` | Android アプリ(Capacitor) |
| `data/terrain.js` | `tools/build_terrain.py` の生成物 |
| `data/ground*.jpg` | 地表の写真。`tools/build_imagery.py` の生成物 |
| `audio/*.mp3` | BGM。`tools/bgm.html` の楽譜を `tools/build_bgm.py` で書き出したもの |

## Android アプリ

パッケージ名は `jp.techgym.matterhorn`。ゲームのファイルを同梱する Capacitor のアプリで、横画面固定です。

- 動作確認用のリリース画面: https://github.com/techgymjp/matterhorn/releases/tag/android-latest
- APK 直接: https://github.com/techgymjp/matterhorn/releases/latest/download/matterhorn.apk

<img src="docs/apk-qr.png" alt="リリース画面の QR コード" width="180">

APK はデバッグ署名・テスト広告です。`main` に push すると GitHub Actions(`.github/workflows/android.yml`)が作り直して差し替えます。署名鍵の Secrets 4 つを登録すると、Google Play 用の `matterhorn-release-aab` も Artifacts に出ます。

| 広告 | 出す場面 |
| --- | --- |
| バナー | タイトル・遊び方・ポーズ・結果の画面。滑走中は出さない |
| 全画面 | スタート、もう一度、ポーズからの再開、タイトルに戻るとき(毎回) |
| リワード | 転んだあとの「転ぶ前からやり直す?」。最後まで見ると数秒前の安全な場所から再開(1 ゲーム 5 回まで、10 秒で自動的に結果へ)。結果画面とシェア文に「やり直し N 回」と出る |

- 本番の広告ユニット ID は `js/ads.js` の `production`、アプリ ID は `android/app/src/main/res/values/strings.xml` の `admob_app_id`。未登録の種類は本番ビルドで出ません。
- 本番の広告は Google Play 用の .aab だけに入ります。自分でタップしないでください。
- `// @web-only` を付けた行は、アプリに入れるファイルから取り除かれます。
- ストアの掲載文と画像は `docs/store/`。

手元でビルドするとき:

```bash
npm ci
npm run android:sync
npm run android:open
```

## データとライセンス

- 標高: © swisstopo(swissALTI3D)。遠景は Copernicus EU-DEM(AWS Terrain Tiles 経由)
- 地表の写真: contains modified Copernicus Sentinel data 2020
- 建物・道路・川: © OpenStreetMap contributors, Overture Maps Foundation(ODbL)
- Three.js: MIT(`lib/three-LICENSE.txt`)

## ライセンス

コード・画像・音の著作権はテックジム株式会社に帰属します(All rights reserved)。許可なく複製・改変・再配布・公開・販売することはできません。テックジムの受講生が学習目的で複製・改変することは許可しますが、アプリストアでの公開や広告の掲載などの商用利用はできません。同梱のライブラリ・フォント・地図データは、それぞれのライセンスに従います。詳しくは `LICENSE` を見てください。
