// ゲームのファイルを www/ にまとめる。アプリ（Android）に入れるときは --app を付ける
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..'), out = path.join(root, 'www'), app = process.argv.includes('--app');
fs.rmSync(out, { recursive: true, force: true });
for (const item of ['index.html', 'style.css', 'js', 'lib', 'data', 'audio', 'fonts', 'ogp.jpg']) {
  if (app && item === 'ogp.jpg') continue;
  fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
}
// Google Play 用のビルドでは本番の広告を使う
const mode = process.env.ADMOB_MODE === 'production' ? 'production' : 'test';
// 遊び方ページに出すバージョン（CI では VERSION_NAME / VERSION_CODE を使う）
const version = process.env.VERSION_CODE
  ? `v${process.env.VERSION_NAME || require('../package.json').version} (build ${process.env.VERSION_CODE})`
  : 'dev';
if (app) {
  fs.writeFileSync(path.join(out, 'js', 'ads-config.js'), `// ビルド時に生成\nwindow.AD_MODE = '${mode}';\n`);
  fs.writeFileSync(path.join(out, 'js', 'build-info.js'), `// ビルド時に生成\nwindow.APP_VERSION = '${version}';\n`);
  // GitHub Pages は main をそのまま公開しているので、生成した 2 ファイルはアプリ用の index.html からだけ読み込む
  const html = path.join(out, 'index.html'), s = fs.readFileSync(html, 'utf8'), mark = '<!-- app-config -->';
  if (!s.includes(mark)) throw new Error(`${mark} not found in index.html`);
  fs.writeFileSync(html, s.replace(mark, '<script src="js/ads-config.js"></script>\n<script src="js/build-info.js"></script>'));
  // Web 版だけの行（確認用の公開 API など）をアプリから取り除く
  for (const f of ['js/game.js', 'js/scene.js']) {
    const p = path.join(out, f), lines = fs.readFileSync(p, 'utf8').split('\n'), kept = lines.filter(l => !l.includes('@web-only'));
    if (kept.length === lines.length) throw new Error(`@web-only not found in ${f}`);
    fs.writeFileSync(p, kept.join('\n'));
  }
}
console.log(`built web assets into www/ (${app ? 'app' : 'web'}, ads: ${mode}, version: ${version})`);
