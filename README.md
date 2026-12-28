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
| `data/terrain.js` | `tools/build_terrain.py` の生成物 |
| `data/ground*.jpg` | 地表の写真。`tools/build_imagery.py` の生成物 |
| `audio/*.mp3` | BGM。`tools/bgm.html` の楽譜を `tools/build_bgm.py` で書き出したもの |

## データとライセンス

- 標高: © swisstopo(swissALTI3D)。遠景は Copernicus EU-DEM(AWS Terrain Tiles 経由)
- 地表の写真: contains modified Copernicus Sentinel data 2020
- 建物・道路・川: © OpenStreetMap contributors, Overture Maps Foundation(ODbL)
- Three.js: MIT(`lib/three-LICENSE.txt`)
