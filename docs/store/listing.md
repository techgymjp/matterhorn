# Google Play ストア掲載情報

20 言語の素材を `techgymjp/play-publisher` の Actions で登録します(手順はそのリポジトリの README)。

| もの | 場所 | 作り直し方 |
| --- | --- | --- |
| 掲載文(原稿) | `listings/src/<言語>.txt`(1 行目=アプリ名、2 行目=簡単な説明、以降=詳しい説明) | 直したら `python3 tools/build_listings.py` |
| 掲載文(登録用) | `listings/listings.json` | 上の生成物 |
| スクリーンショット・フィーチャーグラフィック | `play/<言語>/` | `tools/store/shots.js` で撮り、`tools/store/compose.js` で見出しを付ける |
| 画像の見出し | `shot-text/headlines.json` | |
| リリースノート | `release-notes.json` | |

## Play Console「アプリのコンテンツ」の回答の目安

- **プライバシー ポリシー**: https://techgym.jp/privacy-policy/
- **広告**: 「はい、広告を含みます」
- **アプリのアクセス権**: 「制限なし（ログイン不要）」
- **広告 ID**: 「使用する」（広告またはマーケティング、アナリティクス）
- **ターゲット ユーザー**: 13 歳以上（13 歳未満を含めると広告に制限がかかる）
- **データ セーフティ**: アプリ自体は個人情報を集めない。AdMob が広告 ID とアプリの操作を、広告とアナリティクスの目的で収集・共有する。通信は暗号化されている。※ AdMob の公式ガイドで最終確認すること
- **コンテンツのレーティング**: ゲーム → 暴力表現なし（スキーで転倒する。流血なし）
