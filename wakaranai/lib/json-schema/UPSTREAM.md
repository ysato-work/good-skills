# @cfworker/json-schema の取り込み

- URL: https://github.com/cfworker/cfworker （npm のパッケージ名は `@cfworker/json-schema`）
- 版: 4.1.1
- npm が記録する git の commit: 5409fdc2bd144f68e8b28c61c71fcb16600000a6
- npm のハッシュ（dist.integrity）: sha512-gAmrUZSGtKc3AiBL71iNWxDsyUC5uMaKKGdvzYsBoTW/xi42JQHl7eKV2OYzCUqvc+D2RCcf7EXY2iCyFIk6og==
- 取り込んだ日: 2026-10-29
- 取り込んだ理由: JSON の検査器は取り込み、依存としては宣言しない方針のため。利用者に `npm install` を求めない
- 取り込んだもの: npm パッケージの `dist/esm/` の `.js` 9 ファイル（型宣言と source map は入れていない）。license はリポジトリの `LICENSE.md`
- 手を加えた点: 無し。`package.json` は、この階層の .js を ESM として読ませるためだけのファイルで、依存は無い。

## 更新手順

`dist/esm/` の 9 ファイル（`deep-compare-strict.js`、`dereference.js`、`format.js`、`index.js`、`pointer.js`、`types.js`、`ucs2-length.js`、`validate.js`、`validator.js`）を入れ替える。`package.json` は入れ替えない。

入れ替えたら、`wakaranai/lib/box-validate.mjs` が使う `Validator` だけが変わっていないことと、`wakaranai/lib/box-validate.test.mjs` が通ることを見る。
