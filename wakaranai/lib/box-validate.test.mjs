import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkDocument } from "./box-validate.mjs";

const skillPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "skills",
  "aa",
  "SKILL.md",
);

// 「## 見本」の json は、スキル定義書が書き手に見せる JSON なので、Schema に合うのが前提である。
function readSample() {
  const section = readFileSync(skillPath, "utf8")
    .split(/^## /m)
    .find((part) => part.split("\n")[0] === "見本");
  assert.notEqual(
    section,
    undefined,
    "SKILL.md に「## 見本」の節がありません。",
  );
  return JSON.parse(section.match(/```json\n([\s\S]*?)```/)[1]);
}

const part = (...lines) => ({ lines });

const valid = {
  "見本の JSON": readSample(),
  空の文書: {},
  罫線の種類を文書全体で選ぶ: { blocks: [part("a")], line: "heavy" },
  "box の中の rule": {
    blocks: [{ box: [part("a"), { rule: true }, part("b")] }],
  },
  "stack の中の rule": { blocks: [{ box: [{ stack: [{ rule: true }] }] }] },
  "row の中の align": {
    blocks: [
      {
        row: [
          { lines: ["a"], align: "top" },
          { lines: ["b"], align: "middle" },
        ],
        gap: 0,
      },
    ],
  },
  "字下げの木の below": {
    blocks: [
      { tree: { label: "親", below: [{ label: "子" }] }, style: "indent" },
    ],
  },
  "字下げの木の children": {
    blocks: [
      { tree: { label: "親", children: [{ label: "子" }] }, style: "indent" },
    ],
  },
  箱つきの木の上の枝: {
    blocks: [
      {
        tree: {
          label: "親",
          above: [{ label: "兄" }],
          below: [{ label: "子", children: [{ label: "孫" }] }],
        },
        style: "box",
      },
    ],
  },
  loop: {
    blocks: [
      { loop: { blocks: [part("a"), part("b")], back: 1, label: "戻る" } },
    ],
  },
  table: { blocks: [{ table: { head: ["a"], rows: [["1"], ["2"]] } }] },
};

for (const [name, document] of Object.entries(valid)) {
  test(`合う: ${name}`, () => {
    assert.equal(checkDocument(document), null);
  });
}

// 合わない JSON は、場所と直し方を日本語で示して、1 行から数行で返す。
const invalid = [
  [
    "部品が 2 つ",
    { blocks: [{ lines: ["a"], bar: "x" }] },
    "/blocks/0: 部品が 2 つ以上あります",
  ],
  ["部品が無い", { blocks: [{}] }, "/blocks/0: 部品のキーが分かりません"],
  [
    "知らないキー",
    { blocks: [{ lines: ["a"], foo: 1 }] },
    '/blocks/0: "foo" は、この場所には書けません',
  ],
  [
    "文書の外側の知らないキー",
    { blocks: [], foo: 1 },
    '"foo" は、この場所には書けません',
  ],
  [
    "blocks が並びでない",
    { blocks: { lines: ["a"] } },
    "/blocks: 型が違います",
  ],
  [
    "罫線の種類が違う",
    { blocks: [{ lines: ["a"], line: "dotted" }] },
    "/blocks/0/line: 書ける値は",
  ],
  [
    "lines が文字の並びでない",
    { blocks: [{ lines: "abc" }] },
    "/blocks/0/lines: 型が違います",
  ],
  ["bar が文字でない", { blocks: [{ bar: 1 }] }, "/blocks/0/bar: 型が違います"],
  [
    "row の外の align",
    { blocks: [{ box: [{ lines: ["a"], align: "top" }] }] },
    '"align" は row の中の部品にだけ書けます',
  ],
  [
    "align の値が違う",
    { blocks: [{ row: [{ lines: ["a"], align: "left" }] }] },
    "/blocks/0/row/0/align: 書ける値は",
  ],
  [
    "row 以外の gap",
    { blocks: [{ lines: ["a"], gap: 2 }] },
    '/blocks/0: "gap" は、この場所には書けません',
  ],
  [
    "gap が小数",
    { blocks: [{ row: [part("a")], gap: 1.5 }] },
    "/blocks/0/gap: 型が違います",
  ],
  ["gap が負", { blocks: [{ row: [part("a")], gap: -1 }] }, "/blocks/0/gap"],
  [
    "row の中の rule",
    { blocks: [{ row: [{ rule: true }] }] },
    "rule は box の中だけで使えます",
  ],
  [
    "箱の外の rule",
    { blocks: [{ rule: true }] },
    "rule は box の中だけで使えます",
  ],
  [
    "rule が true でない",
    { blocks: [{ box: [{ rule: false }] }] },
    "/blocks/0/box/0",
  ],
  [
    "tree の style が無い",
    { blocks: [{ tree: { label: "a" } }] },
    '/blocks/0: "style" が要ります',
  ],
  [
    "tree の style の値が違う",
    { blocks: [{ tree: { label: "a" }, style: "foo" }] },
    '"style" には "indent" か "box"',
  ],
  [
    "字下げの木の above",
    {
      blocks: [
        { tree: { label: "a", above: [{ label: "b" }] }, style: "indent" },
      ],
    },
    '/blocks/0/tree: "above" は',
  ],
  [
    "below と children の両方",
    {
      blocks: [
        { tree: { label: "a", below: [], children: [] }, style: "indent" },
      ],
    },
    "below と children の両方は書けません",
  ],
  [
    "木の枝が文字",
    { blocks: [{ tree: { label: "a", below: ["x"] }, style: "box" }] },
    "/blocks/0/tree/below/0: 型が違います",
  ],
  [
    "箱つきの木の子の above",
    {
      blocks: [
        {
          tree: {
            label: "a",
            children: [{ label: "b", above: [{ label: "c" }] }],
          },
          style: "box",
        },
      ],
    },
    '"above" は',
  ],
  [
    "上の枝が枝を持つ",
    {
      blocks: [
        {
          tree: {
            label: "a",
            above: [{ label: "b", children: [{ label: "c" }] }],
          },
          style: "box",
        },
      ],
    },
    '"children" は、この場所には書けません',
  ],
  [
    "table の形が違う",
    { blocks: [{ table: { head: ["a"] } }] },
    '/blocks/0/table: "rows" が要ります',
  ],
  [
    "loop の back が無い",
    { blocks: [{ loop: { blocks: [part("a")] } }] },
    '/blocks/0/loop: "back" が要ります',
  ],
  [
    "loop の blocks が空",
    { blocks: [{ loop: { blocks: [], back: 1 } }] },
    "/blocks/0/loop/blocks: 空にはできません",
  ],
];

for (const [name, document, expected] of invalid) {
  test(`合わない: ${name}`, () => {
    const message = checkDocument(document);
    assert.equal(
      typeof message,
      "string",
      "Schema に合わないのに、止まらなかった",
    );
    assert.ok(
      message.startsWith(
        "入力の JSON が、スキル定義書の JSON Schema に合いません。",
      ),
      message,
    );
    assert.ok(
      message.includes(expected),
      `期待した文言が無い: ${expected}\n${message}`,
    );
  });
}

test("合わない JSON の失敗は、書き手が選ばなかった部品の分を並べず、短く返す", () => {
  for (const [, document] of invalid) {
    const lines = checkDocument(document).split("\n");
    assert.ok(
      lines.length <= 4,
      `行が多すぎる（${lines.length} 行）\n${lines.join("\n")}`,
    );
  }
});
