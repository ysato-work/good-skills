# get-east-asian-width の取り込み

- URL: https://github.com/sindresorhus/get-east-asian-width
- 版: v1.7.0
- タグオブジェクトの SHA: e933d5682686f87c1b52daec4f13033f1c7efc9b
- タグが指す commit: 4d326374582406bdd9b430f992423a8c63dbadda
- 取り込んだ日: 2026-10-13
- 取り込んだ理由: 依存としては宣言しない。設計書 `docs/superpowers/specs/2026-10-13-wakaranaiにaaスキルを追加-design.md` の「幅の表は get-east-asian-width を取り込み、依存としては宣言しない」
- Unicode の版: 未記載。v1.7.0 の readme は「latest Unicode data」とだけ書いてあり、`lookup-data.js` の先頭にも版は無い
- 手を加えた点: `package.json` はこの階層の .js を ESM として読ませるためだけのファイル。依存は無い

## 更新手順

`index.js`、`lookup.js`、`lookup-data.js`、`utilities.js` の 4 ファイルを入れ替える。`package.json` は入れ替えない。

入れ替えたら、`wakaranai/lib/box.mjs` が `eastAsianWidthType` だけを呼んでいることを見る。`index.js` の別名（`_isFullWidth`）は、upstream が消すまで残す。このフォークの宿題ではない。
