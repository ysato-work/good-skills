# wakaranai の評価ケース

`wakaranai`・`kimoi`・`aa` の 3 スキルが、決まった発話で発動するか、発動しないべき発話で発動しないかを、`claude plugin eval` で確かめる。
スキルの `description` を直したあとに回し、前は発動した発話で発動しなくなっていないかを見る。

## ケース

| ケース | 発話 | 期待 |
| --- | --- | --- |
| `wakaranai-fires` | 直前の発言の引用と `wakaranai` | `wakaranai` が呼ばれる |
| `wakaranai-synonym-silent` | 同じ引用と「分からない」 | `wakaranai` が呼ばれない |
| `kimoi-fires` | 引用と `kimoi` | `kimoi` が呼ばれる |
| `sangyo-fires` | 引用と `sangyo` | `kimoi` が呼ばれる |
| `kimoi-synonym-silent` | 引用と「キモい」 | `kimoi` が呼ばれない |
| `aa-fires` | `aa` と説明してほしい対象 | `aa` が呼ばれる |
| `aa-word-absent-silent` | 「アスキーアートで説明して」 | `aa` が呼ばれない |

採点役は `tool_used` だけで、トークンを使う採点役（`llm`、`baseline`）は使わない。
各ケースの採点役は `graders/` にある。

## 回し方

リポジトリのルートから、サンドボックスの外で回す。
`claude` を呼ぶのでネットワークと鍵が要る。
CI では回さない。

対象は `./wakaranai` とパスで渡す。
`wakaranai` と名前だけで渡すと、公式文書の表では、インストール済みの版を指す。
作業場所で直したばかりの版が評価されない。

安く回す（1 ケース 1 回、プラグインなしの比較なし）。

```
claude plugin eval ./wakaranai --trust-plugin --ablation none --runs 1 --model sonnet --no-publish --max-cost-usd 3
```

1 ケースだけ回す。

```
claude plugin eval ./wakaranai --trust-plugin --ablation none --runs 1 --model sonnet --no-publish --case kimoi-fires
```

「発動しない」ケースは、プラグインが読まれていなくても通る。
`--case` で単独に回して通っても、プラグインが読まれた証拠にならない。
全ケースを回し、「発動する」ケースが通ったことを一緒に見る。

対象と `--runs`、`--ablation` を外した既定は、1 ケース 3 回 × 2 腕（プラグインあり・なし）である。
結果は `wakaranai/evals/results/<時刻>/` に出る。
git は追跡しない。

終了コードは、閾値を下回るケースがあれば 1。
`--max-cost-usd` の上限に達したときと、認証が拒否されたときは 2。

## ケース定義の確認

ケース定義が崩れていないことは、費用なしで確かめられる。

```
node --test wakaranai/lib/evals.test.mjs
```

## 注意

- 評価の実行は、1 回ごとに利用者の設定や他のプラグインを読まない。日常の環境と発動のしやすさが違いうる。
- ケースの発話は、直前の発言を本文に埋め込んである。本物の会話の履歴ではない。
- `claude plugin eval` の仕様は <https://code.claude.com/docs/en/plugin-evals.md>。
