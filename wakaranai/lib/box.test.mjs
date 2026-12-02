import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  characterWidth,
  displayWidth,
  renderDocument,
  STYLES,
} from "./box.mjs";

test("字の幅は Unicode の区分で決まる", () => {
  assert.equal(characterWidth("a"), 1);
  assert.equal(characterWidth(" "), 1);
  assert.equal(characterWidth("あ"), 2);
  assert.equal(characterWidth("漢"), 2);
  assert.equal(characterWidth("✅"), 2);
  assert.equal(
    characterWidth("①"),
    undefined,
    "丸数字は曖昧幅。strict では弾く",
  );
  assert.equal(
    characterWidth("🏷"),
    undefined,
    "Neutral はどちらのモードでも弾く",
  );
  assert.equal(
    characterWidth("╔"),
    undefined,
    "罫線の記号は曖昧幅。strict では弾く",
  );
});

test("ambiguous モードでは曖昧幅を 1 桁として通す", () => {
  assert.equal(characterWidth("①", "ambiguous"), 1);
  assert.equal(characterWidth("╔", "ambiguous"), 1);
  assert.equal(characterWidth("←", "ambiguous"), 1);
  assert.equal(characterWidth("あ", "ambiguous"), 2, "Wide は変わらない");
  assert.equal(
    characterWidth("🏷", "ambiguous"),
    undefined,
    "Neutral は通さない",
  );
  assert.equal(
    characterWidth("🌬", "ambiguous"),
    undefined,
    "Neutral は通さない",
  );
});

test("端末まかせの字を幅として数えようとすると止まる", () => {
  assert.throws(() => displayWidth("①"), /端末によって幅が変わる字/);
  assert.equal(displayWidth("①", "ambiguous"), 1);
});

test("混ざった文字列の幅を足し上げる", () => {
  assert.equal(displayWidth("ab"), 2);
  assert.equal(displayWidth("あい"), 4);
  assert.equal(displayWidth("aあ"), 3);
});

test("罫線の字の表が 4 種類ある", () => {
  assert.deepEqual(Object.keys(STYLES).sort(), [
    "ascii",
    "double",
    "heavy",
    "light",
  ]);
  for (const [name, style] of Object.entries(STYLES)) {
    for (const key of [
      "tl",
      "tm",
      "tr",
      "ml",
      "mm",
      "mr",
      "bl",
      "bm",
      "br",
      "bandTl",
      "bandTr",
      "h",
      "v",
      "band",
      "branch",
      "last",
      "cont",
    ]) {
      assert.equal(typeof style[key], "string", `${name} の ${key} が無い`);
      assert.notEqual(style[key], "", `${name} の ${key} が空`);
    }
  }
});

test("罫線 4 種類それぞれで、箱の右端がそろう", () => {
  for (const line of Object.keys(STYLES)) {
    const mode = line === "ascii" ? "strict" : "ambiguous";
    const lines = renderDocument(
      {
        blocks: [{ box: [{ lines: ["日本語 🧹", "ascii only", "✅ ❌ 🤖"] }] }],
      },
      { mode, line },
    );
    const widths = new Set(lines.map((text) => displayWidth(text, mode)));
    assert.equal(
      widths.size,
      1,
      `${line}: そろっていない桁 ${[...widths].join(", ")}`,
    );
    assert.equal([...lines[0]][0], STYLES[line].tl, `${line}: 左上の角が違う`);
    assert.equal(
      [...lines[0]].at(-1),
      STYLES[line].tr,
      `${line}: 右上の角が違う`,
    );
  }
});

test("strict では、罫線に ascii 以外を指定しても ascii に落ちる", () => {
  const lines = renderDocument(
    { blocks: [{ box: [{ lines: ["あ"] }] }], line: "light" },
    { mode: "strict" },
  );
  assert.match(lines[0], /^\+-+\+$/);
});

test("入れ子と横並びでもそろう", () => {
  const lines = renderDocument(
    { blocks: [{ box: [{ lines: ["外"] }, { box: [{ lines: ["内 🟢"] }] }] }] },
    { mode: "ambiguous" },
  );
  assert.equal(
    new Set(lines.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
  );

  const row = renderDocument(
    {
      blocks: [
        { row: [{ lines: ["あいう"] }, { lines: ["x"], align: "middle" }] },
      ],
    },
    { mode: "ambiguous" },
  );
  assert.equal(row.length, 1);
  assert.match(row[0], /^あいう\s+x$/);
});

test("枠なしで束ねられる", () => {
  const lines = renderDocument(
    { blocks: [{ stack: [{ lines: ["あ"] }, { lines: ["い"] }] }] },
    { mode: "ambiguous" },
  );
  assert.deepEqual(lines, ["あ", "い"], "空行が入らない");
});

test("横並びの中に、枠なしで 2 つ積める", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          row: [
            { box: [{ lines: ["左"] }] },
            {
              stack: [
                { box: [{ lines: ["右上"] }] },
                { box: [{ lines: ["右下"] }] },
              ],
            },
          ],
          gap: 1,
        },
      ],
    },
    { mode: "ambiguous" },
  );
  const widths = new Set(lines.map((text) => displayWidth(text, "ambiguous")));
  assert.equal(widths.size, 1, `そろっていない桁 ${[...widths].join(", ")}`);
  assert.equal(
    lines.length,
    6,
    "左の箱は 3 行。右は 2 つの箱で 6 行。横並びの高さは 6 行になる",
  );
});

test("箱の中に横の仕切り線が引ける", () => {
  const lines = renderDocument(
    {
      blocks: [
        { box: [{ lines: ["見出し"] }, { rule: true }, { lines: ["中身"] }] },
      ],
    },
    { mode: "ambiguous" },
  );
  assert.equal(
    new Set(lines.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
  );
  assert.equal(lines[2], "├────────┤", "仕切り線が箱の幅いっぱいに引かれる");
});

test("rule を box の外で使うと止まる", () => {
  assert.throws(
    () => renderDocument({ blocks: [{ rule: true }] }, { mode: "ambiguous" }),
    /rule は box の中だけで使えます/,
  );
});

test("表が組める。列の幅が全行でそろう", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          table: {
            head: ["げんいん", "かくにん", "なおしかた"],
            rows: [
              ["とびらの すきま", "紙を はさむ", "ゴムを みる"],
              ["ほこり", "うしろ", "そうじ"],
            ],
          },
        },
      ],
    },
    { mode: "ambiguous" },
  );
  assert.equal(
    new Set(lines.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
  );
  assert.equal(lines.length, 6, "上辺 + 見出し + 仕切り + 2 行 + 下辺");
  assert.match(lines[2], /^├─+┼─+┼─+┤$/);
});

test("表の罫線も種類を選べる", () => {
  const lines = renderDocument(
    { blocks: [{ table: { head: ["あ"], rows: [["い"]] } }], line: "light" },
    { mode: "ambiguous" },
  );
  // 「あ」は幅 2 なので、列の幅は 2。罫線は 2 + 2 = 4 本になる。
  assert.equal(lines[0], "┌────┐");
  assert.equal(lines[1], "│ あ │");
  assert.equal(lines[2], "├────┤");
  assert.equal(lines[3], "│ い │");
  assert.equal(lines[4], "└────┘");
});

test("箱の中に表を入れられる", () => {
  const lines = renderDocument(
    { blocks: [{ box: [{ table: { head: ["あ"], rows: [["い"]] } }] }] },
    { mode: "ambiguous" },
  );
  assert.equal(
    new Set(lines.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
  );
});

test("字下げの木が組める", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          tree: {
            label: "社長",
            children: [
              {
                label: "開発部長",
                children: [{ label: "佐藤" }, { label: "鈴木" }],
              },
              { label: "経理部長" },
            ],
          },
          style: "indent",
        },
      ],
      line: "light",
    },
    { mode: "ambiguous" },
  );
  assert.deepEqual(lines, [
    "社長",
    "├─ 開発部長",
    "│  ├─ 佐藤",
    "│  └─ 鈴木",
    "└─ 経理部長",
  ]);
});

test("strict では、字下げの木の枝も ASCII になる", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          tree: {
            label: "社長",
            children: [{ label: "開発部長" }, { label: "経理部長" }],
          },
          style: "indent",
        },
      ],
    },
    { mode: "strict" },
  );
  assert.deepEqual(lines, ["社長", "+-- 開発部長", "+-- 経理部長"]);
});

const renderIndentDocument = (tree) =>
  renderDocument(
    { blocks: [{ tree, style: "indent" }], line: "light" },
    { mode: "ambiguous" },
  );

test("字下げの木で、below に書いた枝が出る", () => {
  const lines = renderIndentDocument({
    label: "親",
    below: [{ label: "子1" }, { label: "子2" }],
  });
  assert.deepEqual(lines, ["親", "├─ 子1", "└─ 子2"]);
});

test("strict では、字下げの木の below の枝も ASCII になる", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          tree: {
            label: "社長",
            below: [{ label: "開発部長" }, { label: "経理部長" }],
          },
          style: "indent",
        },
      ],
    },
    { mode: "strict" },
  );
  assert.deepEqual(lines, ["社長", "+-- 開発部長", "+-- 経理部長"]);
});

test("字下げの木では、枝を children に書いても below に書いても同じ出力になる", () => {
  const render = (key) =>
    renderIndentDocument({
      label: "社長",
      [key]: [{ label: "開発部長" }, { label: "経理部長" }],
    });
  assert.deepEqual(render("children"), ["社長", "├─ 開発部長", "└─ 経理部長"]);
  assert.deepEqual(render("below"), render("children"));
});

for (const [rootKey, childKey] of [
  ["children", "below"],
  ["below", "children"],
]) {
  test(`字下げの木で、根が ${rootKey} で子が ${childKey} でも孫まで出る`, () => {
    const lines = renderIndentDocument({
      label: "社長",
      [rootKey]: [
        {
          label: "開発部長",
          [childKey]: [{ label: "佐藤" }, { label: "鈴木" }],
        },
        { label: "経理部長" },
      ],
    });
    assert.deepEqual(lines, [
      "社長",
      "├─ 開発部長",
      "│  ├─ 佐藤",
      "│  └─ 鈴木",
      "└─ 経理部長",
    ]);
  });
}

test("字下げの木で、最後の枝の下の below も children と同じ出力になる", () => {
  const render = (key) =>
    renderIndentDocument({
      label: "社長",
      [key]: [
        { label: "開発部長" },
        { label: "経理部長", [key]: [{ label: "田中" }, { label: "高橋" }] },
      ],
    });
  assert.deepEqual(render("children"), [
    "社長",
    "├─ 開発部長",
    "└─ 経理部長",
    "   ├─ 田中",
    "   └─ 高橋",
  ]);
  assert.deepEqual(render("below"), render("children"));
});

test("字下げの木の根に above を書くと、黙って捨てずに止まる", () => {
  assert.throws(
    () =>
      renderIndentDocument({
        label: "親",
        above: [{ label: "兄" }],
        children: [{ label: "子" }],
      }),
    /above.*いちばん上の親にだけ/,
  );
});

test("字下げの木の孫の節に above を書いても止まる", () => {
  assert.throws(
    () =>
      renderIndentDocument({
        label: "親",
        below: [{ label: "子", above: [{ label: "兄" }] }],
      }),
    /above.*いちばん上の親にだけ/,
  );
});

test("字下げの木では、空の above も止まる", () => {
  assert.throws(
    () => renderIndentDocument({ label: "親", above: [] }),
    /above.*いちばん上の親にだけ/,
  );
});

test("1 つの節に below と children の両方を書くと止まる。字下げでも箱つきでも", () => {
  const tree = {
    label: "親",
    below: [{ label: "子1" }],
    children: [{ label: "子2" }],
  };
  assert.throws(() => renderIndentDocument(tree), /below と children の両方/);
  assert.throws(() => renderBoxTree(tree), /below と children の両方/);
  assert.throws(
    () =>
      renderIndentDocument({
        label: "親",
        below: [{ label: "子", below: [], children: [] }],
      }),
    /below と children の両方/,
  );
});

test("箱つきの木の above は、これまでどおり組める", () => {
  const lines = renderBoxTree({
    label: "親",
    above: [{ label: "兄" }],
    below: [{ label: "子" }],
  });
  assert.equal(
    lines.some((line) => line.includes("兄")),
    true,
  );
});

test("箱つきの木が組める。親の柱と子の取っ手の列が合う", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          tree: {
            label: "社長",
            children: [{ label: "開発" }, { label: "営業" }, { label: "経理" }],
          },
          style: "box",
        },
      ],
      line: "light",
    },
    { mode: "ambiguous" },
  );
  assert.deepEqual(
    lines.map((text) => text.trimEnd()),
    [
      "           ┌──────┐",
      "           │ 社長 │",
      "           └──┬───┘",
      "              │",
      "   ┌──────────┼──────────┐",
      "   │          │          │",
      "┌──┴───┐   ┌──┴───┐   ┌──┴───┐",
      "│ 開発 │   │ 営業 │   │ 経理 │",
      "└──────┘   └──────┘   └──────┘",
    ],
  );
  assert.equal(
    new Set(lines.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
  );
});

test("箱つきの木は、子が 1 つでも組める", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          tree: { label: "親", children: [{ label: "子" }] },
          style: "box",
        },
      ],
      line: "light",
    },
    { mode: "ambiguous" },
  );
  assert.equal(
    new Set(lines.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
  );
  assert.equal(
    lines.some((text) => text.includes("子")),
    true,
  );
});

test("箱つきの木で、上にも下にも枝を出せる", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          tree: {
            label: "親",
            above: [{ label: "兄" }, { label: "姉" }],
            below: [{ label: "A" }, { label: "B" }, { label: "C" }],
          },
          style: "box",
        },
      ],
      line: "light",
    },
    { mode: "ambiguous" },
  );
  assert.deepEqual(
    lines.map((text) => text.trimEnd()),
    [
      "   ┌────┐   ┌────┐",
      "   │ 兄 │   │ 姉 │",
      "   └─┬──┘   └─┬──┘",
      "     │        │",
      "     └────┼───┘",
      "          │",
      "        ┌─┴──┐",
      "        │ 親 │",
      "        └─┬──┘",
      "          │",
      "  ┌───────┼───────┐",
      "  │       │       │",
      "┌─┴─┐   ┌─┴─┐   ┌─┴─┐",
      "│ A │   │ B │   │ C │",
      "└───┘   └───┘   └───┘",
    ],
  );
  assert.equal(
    new Set(lines.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
  );
});

test("children は below と同じ。上の枝だけでも組める", () => {
  const withChildren = renderDocument(
    {
      blocks: [
        { tree: { label: "親", children: [{ label: "子" }] }, style: "box" },
      ],
      line: "light",
    },
    { mode: "ambiguous" },
  );
  const withBelow = renderDocument(
    {
      blocks: [
        { tree: { label: "親", below: [{ label: "子" }] }, style: "box" },
      ],
      line: "light",
    },
    { mode: "ambiguous" },
  );
  assert.deepEqual(withChildren, withBelow);

  const onlyAbove = renderDocument(
    {
      blocks: [
        { tree: { label: "親", above: [{ label: "子" }] }, style: "box" },
      ],
      line: "light",
    },
    { mode: "ambiguous" },
  );
  assert.equal(
    new Set(onlyAbove.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
  );
  assert.equal(
    onlyAbove.some((text) => text.includes("子")),
    true,
  );
  assert.equal(
    onlyAbove.some((text) => text.includes("親")),
    true,
  );
});

const columnsOf = (line, char) => {
  const chars = [...line];
  return chars.flatMap((one, index) =>
    one === char
      ? [displayWidth(chars.slice(0, index).join(""), "ambiguous")]
      : [],
  );
};
const renderBoxTree = (tree) =>
  renderDocument({ blocks: [{ tree, style: "box" }] }, { mode: "ambiguous" });
const leaves = (...labels) => labels.map((label) => ({ label }));
const doubledJunction = /┼[┬┴]|[┬┴]┼/;
const fruitsLabel = "🔖 Fruits果物分類区分";
const fruitBranches = leaves(
  "0:果物一覧 → ✅ 箱詰&出荷処理",
  "1:対象不可 → 💤 処理不要",
  "2:対象除外 → 💤 処理不要",
);
const slantedBranches = leaves("a", "bbbbbbbb", "c");
const straightBranches = leaves("x", "y", "z");
const fiveBranches = leaves("a", "bbbb", "cc", "dddd", "e");

const assertSameWidth = (lines) => {
  assert.equal(
    new Set(lines.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
    lines.join("\n"),
  );
};

const assertNoDoubledJunction = (lines) => {
  assert.equal(
    lines.some((text) => doubledJunction.test(text)),
    false,
    `接続記号が二重に並んでいる\n${lines.join("\n")}`,
  );
};

const assertStemsJoin = (lines, expectations) => {
  const shown = lines.join("\n");
  assertSameWidth(lines);
  assertNoDoubledJunction(lines);
  const rows = lines.flatMap((text, row) => (text.includes("┼") ? [row] : []));
  assert.equal(rows.length, expectations.length, shown);
  const stems = rows.map((row, index) => {
    const found = columnsOf(lines[row], "┼");
    assert.equal(found.length, 1, shown);
    const [stem] = found;
    const { direction, aligned } = expectations[index];
    const [childRow, childChar, parentRow, parentChar] =
      direction === "up"
        ? [row - 2, "┬", row + 2, "┴"]
        : [row + 2, "┴", row - 2, "┬"];
    assert.equal(
      columnsOf(lines[parentRow], parentChar).includes(stem),
      true,
      `親の取っ手が柱と別の列\n${shown}`,
    );
    if (aligned) {
      assert.equal(
        columnsOf(lines[childRow], childChar).includes(stem),
        true,
        `真ん中の子の取っ手が柱と別の列\n${shown}`,
      );
    }

    return stem;
  });
  assert.equal(new Set(stems).size, 1, `上下の柱が別の列\n${shown}`);
};

const down = { direction: "down", aligned: true };
const up = { direction: "up", aligned: true };
const stemCases = [
  [
    "下に 3 つ。柱が真ん中の子の 1 列左",
    { label: fruitsLabel, below: fruitBranches },
    [down],
  ],
  [
    "下に 3 つ。柱が真ん中の子の 1 列右",
    { label: "親", below: slantedBranches },
    [down],
  ],
  [
    "上に 3 つ。柱が真ん中の子の 1 列左",
    { label: fruitsLabel, above: fruitBranches },
    [up],
  ],
  [
    "上に 3 つ。柱が真ん中の子の 1 列右",
    { label: "親", above: slantedBranches },
    [up],
  ],
  [
    "上下に同じ 3 つ。柱が 1 列左",
    { label: fruitsLabel, above: fruitBranches, below: fruitBranches },
    [up, down],
  ],
  [
    "上は柱がずれる幅、下は幅がそろう",
    { label: "親", above: slantedBranches, below: straightBranches },
    [up, down],
  ],
  [
    "上は幅がそろい、下は柱がずれる幅",
    { label: "親", above: straightBranches, below: slantedBranches },
    [up, down],
  ],
  [
    "上下とも柱がずれる幅",
    { label: "親", above: slantedBranches, below: slantedBranches },
    [up, down],
  ],
  [
    "下に 5 つ。柱が 3 番目の子の 1 列右",
    { label: "親", below: fiveBranches },
    [down],
  ],
  [
    "上に 5 つ。柱が 3 番目の子の 1 列右",
    { label: "親", above: fiveBranches },
    [up],
  ],
  [
    "上は柱がずれる幅、下は柱の 1 列以内に子の中心が無い。上下の柱は同じ列にそろう",
    {
      label: "親",
      above: slantedBranches,
      below: leaves("x", "yyyyyyyy", "zzzzzzzzzzzz"),
    },
    [up, { direction: "down", aligned: false }],
  ],
];

for (const [name, tree, expectations] of stemCases) {
  test(`箱つきの木で、柱が親の線につながり、二重の接続記号が出ない: ${name}`, () => {
    assertStemsJoin(renderBoxTree(tree), expectations);
  });
}

for (const direction of ["below", "above"]) {
  test(`strict でも、柱がずれる幅の ${direction} の分岐の段に + が 2 つ並ばない`, () => {
    const lines = renderDocument(
      {
        blocks: [
          {
            tree: { label: "oya", [direction]: slantedBranches },
            style: "box",
          },
        ],
      },
      { mode: "strict" },
    );
    assert.equal(
      lines.some((text) => text.includes("++")),
      false,
      lines.join("\n"),
    );
    assertSameWidth(lines);
  });
}

const unchangedCases = [
  [
    "幅が不ぞろいでも、柱が真ん中の子の中心に重なる 3 つは変わらない",
    { label: "親", below: leaves("abc", "defg", "hi") },
    [
      "           ┌────┐",
      "           │ 親 │",
      "           └─┬──┘",
      "             │",
      "   ┌─────────┼─────────┐",
      "   │         │         │",
      "┌──┴──┐   ┌──┴───┐   ┌─┴──┐",
      "│ abc │   │ defg │   │ hi │",
      "└─────┘   └──────┘   └────┘",
    ],
  ],
  [
    "子が 5 つで柱が 3 番目の子の中心に重なるときは変わらない",
    { label: "親", below: leaves("a", "bb", "ccccc", "dd", "e") },
    [
      "                   ┌────┐",
      "                   │ 親 │",
      "                   └─┬──┘",
      "                     │",
      "  ┌───────┬──────────┼─────────┬────────┐",
      "  │       │          │         │        │",
      "┌─┴─┐   ┌─┴──┐   ┌───┴───┐   ┌─┴──┐   ┌─┴─┐",
      "│ a │   │ bb │   │ ccccc │   │ dd │   │ e │",
      "└───┘   └────┘   └───────┘   └────┘   └───┘",
    ],
  ],
  [
    "子が 2 つで幅が違うときは変わらない",
    { label: "親", below: leaves("aaaaaaaaaa", "b") },
    [
      "           ┌────┐",
      "           │ 親 │",
      "           └─┬──┘",
      "             │",
      "      ┌──────┼─────┐",
      "      │            │",
      "┌─────┴──────┐   ┌─┴─┐",
      "│ aaaaaaaaaa │   │ b │",
      "└────────────┘   └───┘",
    ],
  ],
  [
    "子が 1 つのときは変わらない",
    { label: "親", below: leaves("aaaaaaaaaaaa") },
    [
      "     ┌────┐",
      "     │ 親 │",
      "     └─┬──┘",
      "       │",
      "┌──────┴───────┐",
      "│ aaaaaaaaaaaa │",
      "└──────────────┘",
    ],
  ],
  [
    "柱が真ん中の子の中心から 2 列左に離れるときは直さない",
    { label: "親", below: leaves("aaaaaaaa", "b", "c") },
    [
      "             ┌────┐",
      "             │ 親 │",
      "             └─┬──┘",
      "               │",
      "     ┌─────────┼─┬───────┐",
      "     │           │       │",
      "┌────┴─────┐   ┌─┴─┐   ┌─┴─┐",
      "│ aaaaaaaa │   │ b │   │ c │",
      "└──────────┘   └───┘   └───┘",
    ],
  ],
  [
    "柱が真ん中の子の中心から 2 列右に離れるときは直さない",
    { label: "親", below: leaves("a", "b", "cccccccc") },
    [
      "          ┌────┐",
      "          │ 親 │",
      "          └─┬──┘",
      "            │",
      "  ┌───────┬─┼────────┐",
      "  │       │          │",
      "┌─┴─┐   ┌─┴─┐   ┌────┴─────┐",
      "│ a │   │ b │   │ cccccccc │",
      "└───┘   └───┘   └──────────┘",
    ],
  ],
  [
    "幅 26/26/31 の並びで 2 列離れるときも直さない",
    { label: fruitsLabel, below: [...fruitBranches].reverse() },
    [
      "                                  ┌───────────────────────┐",
      "                                  │ 🔖 Fruits果物分類区分 │",
      "                                  └───────────┬───────────┘",
      "                                              │",
      "             ┌──────────────────────────────┬─┼───────────────────────────────┐",
      "             │                              │                                 │",
      "┌────────────┴─────────────┐   ┌────────────┴─────────────┐   ┌───────────────┴───────────────┐",
      "│ 2:対象除外 → 💤 処理不要 │   │ 1:対象不可 → 💤 処理不要 │   │ 0:果物一覧 → ✅ 箱詰&出荷処理 │",
      "└──────────────────────────┘   └──────────────────────────┘   └───────────────────────────────┘",
    ],
  ],
  [
    "上の枝でも、2 列離れるときは直さない",
    { label: fruitsLabel, above: [...fruitBranches].reverse() },
    [
      "┌──────────────────────────┐   ┌──────────────────────────┐   ┌───────────────────────────────┐",
      "│ 2:対象除外 → 💤 処理不要 │   │ 1:対象不可 → 💤 処理不要 │   │ 0:果物一覧 → ✅ 箱詰&出荷処理 │",
      "└────────────┬─────────────┘   └────────────┬─────────────┘   └───────────────┬───────────────┘",
      "             │                              │                                 │",
      "             └──────────────────────────────┴─┼───────────────────────────────┘",
      "                                              │",
      "                                  ┌───────────┴───────────┐",
      "                                  │ 🔖 Fruits果物分類区分 │",
      "                                  └───────────────────────┘",
    ],
  ],
  [
    "子が 4 つで、どの子の中心も柱の 1 列以内に無いときは直さない",
    { label: "親", below: leaves("a", "bbbb", "cccccc", "d") },
    [
      "                ┌────┐",
      "                │ 親 │",
      "                └─┬──┘",
      "                  │",
      "  ┌────────┬──────┼────┬──────────┐",
      "  │        │           │          │",
      "┌─┴─┐   ┌──┴───┐   ┌───┴────┐   ┌─┴─┐",
      "│ a │   │ bbbb │   │ cccccc │   │ d │",
      "└───┘   └──────┘   └────────┘   └───┘",
    ],
  ],
];

for (const [name, tree, expected] of unchangedCases) {
  test(`箱つきの木で、${name}`, () => {
    const lines = renderBoxTree(tree);
    assert.deepEqual(
      lines.map((text) => text.trimEnd()),
      expected,
    );
    assertSameWidth(lines);
    assertNoDoubledJunction(lines);
  });
}

test("囲んだまとまりの下に、戻り線が引ける", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          loop: {
            blocks: [
              { box: [{ lines: ["甲"] }] },
              { box: [{ lines: ["乙"] }] },
              { box: [{ lines: ["丙"] }] },
            ],
            back: 2,
            label: "戻る",
          },
        },
      ],
      line: "light",
    },
    { mode: "ambiguous" },
  );
  assert.deepEqual(
    lines.map((text) => text.trimEnd()),
    [
      "┌────┐   ┌────┐   ┌────┐",
      "│ 甲 │ → │ 乙 │ → │ 丙 │",
      "└────┘   └────┘   └────┘",
      "           ↑        │",
      "           └────────┘",
      "              戻る",
    ],
  );
  assert.equal(
    new Set(lines.map((text) => displayWidth(text, "ambiguous"))).size,
    1,
  );
});

test("strict では、戻り線の矢印も ASCII になる", () => {
  const lines = renderDocument(
    {
      blocks: [
        {
          loop: {
            blocks: [
              { box: [{ lines: ["あ"] }] },
              { box: [{ lines: ["い"] }] },
            ],
            back: 1,
          },
        },
      ],
    },
    { mode: "strict" },
  );
  assert.equal(lines[1].includes("->"), true);
  assert.equal(lines[3].includes("^"), true);
  assert.equal(lines[1].includes("→"), false);
});

test("見出しの帯は、上の線だけ太く、角もその太さに合わせる", () => {
  const expected = {
    light: ["╒════════╕", "│ 見出し │", "└────────┘"],
    heavy: ["┏━━━━━━━━┓", "┃ 見出し ┃", "┗━━━━━━━━┛"],
    double: ["╔════════╗", "║ 見出し ║", "╚════════╝"],
    ascii: ["+========+", "| 見出し |", "+--------+"],
  };
  for (const [line, want] of Object.entries(expected)) {
    const lines = renderDocument(
      { blocks: [{ bar: "見出し" }], line },
      { mode: "ambiguous" },
    );
    assert.deepEqual(lines, want, `${line}: ${lines.join(" / ")}`);
  }
});

test('木の "style" が無いと止まる', () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [{ tree: { label: "親", children: [{ label: "子" }] } }],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /"style" が要ります/,
  );
});

test('木の "style" が indent でも box でもないと止まる', () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            {
              tree: { label: "親", children: [{ label: "子" }] },
              style: "boxed",
            },
          ],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /"style" には "indent" か "box"/,
  );
});

test("入れ子の木で、下の子が above を持つと止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            {
              tree: {
                label: "親",
                children: [
                  { label: "子A", above: [{ label: "兄1" }, { label: "兄2" }] },
                ],
              },
              style: "box",
            },
          ],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /above.*いちばん上の親にだけ/,
  );
});

test("入れ子の木で、上の子が below を持つと止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            {
              tree: {
                label: "親",
                above: [{ label: "兄", below: [{ label: "孫" }] }],
              },
              style: "box",
            },
          ],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /"below" は、この場所には書けません/,
  );
});

test("入れ子の木で、上の子が children を持つと止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            {
              tree: {
                label: "親",
                above: [{ label: "兄", children: [{ label: "孫" }] }],
              },
              style: "box",
            },
          ],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /"children" は、この場所には書けません/,
  );
});

test("loop のラベルが長すぎると止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            {
              loop: {
                blocks: [
                  { box: [{ lines: ["甲"] }] },
                  { box: [{ lines: ["乙"] }] },
                ],
                back: 1,
                label: "最初からやり直す",
              },
            },
          ],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /戻り線のラベルが長すぎます/,
  );
});

test("loop のラベルが図全体の幅を超えると止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            {
              loop: {
                blocks: [
                  { box: [{ lines: ["甲"] }] },
                  { box: [{ lines: ["乙"] }] },
                ],
                back: 1,
                label: "とてもとても長いラベルのための十文字のせりふ",
              },
            },
          ],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /戻り線のラベルが長すぎます/,
  );
});

test("loop の back がいちばん右のブロックと同じだと止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            {
              loop: {
                blocks: [
                  { box: [{ lines: ["甲"] }] },
                  { box: [{ lines: ["乙"] }] },
                ],
                back: 2,
                label: "戻る",
              },
            },
          ],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /戻り線の戻り先が、いちばん右のブロックと同じです/,
  );
});

test("表の行のセル数が見出しと違うと止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        { blocks: [{ table: { head: ["A", "B"], rows: [["い"]] } }] },
        { mode: "ambiguous" },
      ),
    /表の列の数がそろっていません。見出しは 2 列ですが、1 行目は 1 列です/,
  );
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            { table: { head: ["A", "B"], rows: [["い", "ろ"], ["は"]] } },
          ],
        },
        { mode: "ambiguous" },
      ),
    /2 行目は 1 列です/,
  );
});

test("木の枝を文字だけの並びで書くと止まる。文言に tree と label が入る", () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            { tree: { label: "親", children: ["兄", "弟"] }, style: "box" },
          ],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /tree/,
  );
});

test("bar を並びで書くと止まる。文言に bar が入る", () => {
  assert.throws(
    () =>
      renderDocument(
        { blocks: [{ bar: ["見出し"] }], line: "light" },
        { mode: "ambiguous" },
      ),
    /bar/,
  );
});

test("lines の要素が文字の並びでないと止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        { blocks: [{ lines: ["あ", 3] }], line: "light" },
        { mode: "ambiguous" },
      ),
    /lines/,
  );
  assert.throws(
    () =>
      renderDocument(
        { blocks: [{ lines: "あ" }], line: "light" },
        { mode: "ambiguous" },
      ),
    /lines/,
  );
});

test("table の rows の中身が文字の並びでないと止まる。rows が無くても日本語で止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [{ table: { head: ["あ"], rows: [["い"], [3]] } }],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /table/,
  );
  assert.throws(
    () =>
      renderDocument(
        { blocks: [{ table: { head: ["あ"] } }], line: "light" },
        { mode: "ambiguous" },
      ),
    /table/,
  );
});

test("loop の label が文字でないと止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        {
          blocks: [
            {
              loop: {
                blocks: [{ box: [{ lines: ["甲"] }] }],
                back: 1,
                label: ["戻る"],
              },
            },
          ],
          line: "light",
        },
        { mode: "ambiguous" },
      ),
    /loop/,
  );
});

test("正しい形は今までどおり組める", () => {
  const lines = renderDocument(
    {
      blocks: [
        { bar: "見出し" },
        { tree: { label: "親", children: [{ label: "子" }] }, style: "box" },
        { table: { head: ["あ"], rows: [["い"]] } },
      ],
      line: "light",
    },
    { mode: "ambiguous" },
  );
  assert.equal(lines[0], "╒════════╕", "bar に文字 1 つを書く形");
  assert.equal(
    lines.some((text) => text.includes("│ 子 │")),
    true,
  );
  assert.equal(lines.at(-2), "│ い │", "table のセル");
});

test("戻り先の番号が範囲の外なら止まる", () => {
  assert.throws(
    () =>
      renderDocument(
        { blocks: [{ loop: { blocks: [{ lines: ["あ"] }], back: 3 } }] },
        { mode: "ambiguous" },
      ),
    /戻り先の番号/,
  );
});

/** @type {(row: any, extra?: any, options?: any) => any} */
const renderRow = (
  row,
  extra = {},
  options = { mode: "ambiguous", line: "light" },
) => renderDocument({ blocks: [{ row, ...extra }] }, options);
const part = (...lines) => ({ lines });

test("row の部品は既定で縦の真ん中に寄る。箱と矢印なら、矢印は箱の中身の行に当たる", () => {
  assert.deepEqual(renderRow([{ box: [part("A", "B", "C")] }, part("->")]), [
    "┌───┐",
    "│ A │",
    "│ B │   ->",
    "│ C │",
    "└───┘",
  ]);
  assert.deepEqual(renderRow([{ box: [part("A")] }, part("->")]), [
    "┌───┐",
    "│ A │   ->",
    "└───┘",
  ]);
});

test("高さの差が偶数でも奇数でも、上に足す空行は差の半分の切り捨て", () => {
  assert.deepEqual(
    renderRow([part("a", "b", "c", "d", "e"), part("X")]),
    ["a", "b", "c   X", "d", "e"],
    "差 4",
  );
  assert.deepEqual(
    renderRow([part("a", "b", "c", "d"), part("X")]),
    ["a", "b   X", "c", "d"],
    "差 3",
  );
  assert.deepEqual(
    renderRow([part("a", "b"), part("X")]),
    ["a   X", "b"],
    "差 1",
  );
  assert.deepEqual(
    renderRow([part("a", "b", "c", "d", "e"), part("X", "Y")]),
    ["a", "b   X", "c   Y", "d", "e"],
    "差 3 で 2 行の部品",
  );
});

test("高さが同じなら空行は足さない。部品が 1 つだけでも変わらない", () => {
  assert.deepEqual(renderRow([part("a", "b"), part("X", "Y")]), [
    "a   X",
    "b   Y",
  ]);
  assert.deepEqual(renderRow([part("a", "b")]), ["a", "b"]);
});

test("いちばん背の高い部品が先頭でなくても、それを基準に寄る", () => {
  assert.deepEqual(renderRow([part("X"), part("a", "b", "c", "d", "e")]), [
    "    a",
    "    b",
    "X   c",
    "    d",
    "    e",
  ]);
});

test("align: top は上揃え", () => {
  assert.deepEqual(
    renderRow([part("a", "b", "c", "d", "e"), { lines: ["X"], align: "top" }]),
    ["a   X", "b", "c", "d", "e"],
  );
  assert.deepEqual(
    renderRow([
      { lines: ["a", "b", "c"], align: "top" },
      { lines: ["X"], align: "top" },
    ]),
    ["a   X", "b", "c"],
    "全部 top",
  );
});

test("align: middle を明示しても既定と同じ", () => {
  assert.deepEqual(
    renderRow([
      part("a", "b", "c", "d", "e"),
      { lines: ["X"], align: "middle" },
    ]),
    ["a", "b", "c   X", "d", "e"],
  );
});

test("top と既定の部品を混ぜられる", () => {
  assert.deepEqual(
    renderRow([
      part("a", "b", "c", "d", "e"),
      { lines: ["X"], align: "top" },
      part("p", "q", "r"),
    ]),
    ["a   X", "b       p", "c       q", "d       r", "e"],
  );
  assert.deepEqual(
    renderRow([
      { box: [part("A", "B", "C")] },
      part("->"),
      { box: [part("D")], align: "top" },
    ]),
    [
      "┌───┐        ┌───┐",
      "│ A │        │ D │",
      "│ B │   ->   └───┘",
      "│ C │",
      "└───┘",
    ],
  );
});

test("gap の既定は 3。gap を指定しても align は効く", () => {
  assert.deepEqual(renderRow([part("a"), part("b")]), ["a   b"]);
  assert.deepEqual(renderRow([part("a", "b", "c"), part("X")], { gap: 1 }), [
    "a",
    "b X",
    "c",
  ]);
});

test("strict でも箱と矢印の位置は同じ", () => {
  assert.deepEqual(
    renderRow(
      [{ box: [part("A", "B", "C")] }, part("->")],
      {},
      { mode: "strict" },
    ),
    ["+---+", "| A |", "| B |   ->", "| C |", "+---+"],
  );
});

test("row の中の row は外の row の部品なので align を書ける。内側の中も真ん中揃い", () => {
  assert.deepEqual(
    renderRow([{ row: [part("a", "b", "c"), part("X")] }, part("Y")]),
    ["a", "b   X   Y", "c"],
  );
  assert.deepEqual(
    renderRow([
      part("a", "b", "c"),
      { row: [part("x"), part("y")], align: "top" },
    ]),
    ["a   x   y", "b", "c"],
  );
});

const badValues = [
  ['"bottom"', "bottom"],
  ["数値", 1],
  ['"center"', "center"],
  ['大文字 "Top"', "Top"],
  ["空文字", ""],
  ["真偽値", true],
  ["配列", ["top"]],
  ["null", null],
];

for (const [name, value] of badValues) {
  test(`align に ${name} を書くと、書ける値を日本語で示して止まる`, () => {
    assert.throws(
      () => renderRow([{ lines: ["a"], align: value }]),
      /"top".*"middle"/,
    );
  });
}

test("複数の部品のうち後ろだけ align が不正でも止まる", () => {
  assert.throws(
    () =>
      renderRow([
        part("a"),
        { lines: ["b"], align: "top" },
        { lines: ["c"], align: "bottom" },
      ]),
    /"top".*"middle"/,
  );
});

const misplaced = {
  "row そのものに top": {
    blocks: [{ row: [part("a"), part("b")], align: "top" }],
  },
  "row そのものに middle": {
    blocks: [{ row: [part("a"), part("b")], align: "middle" }],
  },
  "row そのものに不正な値": { blocks: [{ row: [part("a")], align: "bottom" }] },
  "box の中の row そのもの": {
    blocks: [{ box: [{ row: [part("a")], align: "top" }] }],
  },
  "一番外の blocks 直下の部品": { blocks: [{ lines: ["a"], align: "top" }] },
  "一番外の blocks 直下の box": {
    blocks: [{ box: [part("a")], align: "top" }],
  },
  "box の中の部品": { blocks: [{ box: [{ lines: ["a"], align: "top" }] }] },
  "stack の中の部品": { blocks: [{ stack: [{ lines: ["a"], align: "top" }] }] },
  "loop の中の部品": {
    blocks: [
      {
        loop: {
          blocks: [part("a", "b", "c"), { lines: ["x"], align: "top" }],
          back: 1,
        },
      },
    ],
  },
};

for (const [name, document] of Object.entries(misplaced)) {
  test(`row の直下でない場所（${name}）に align を書くと、描画前に止まる`, () => {
    assert.throws(
      () => renderDocument(document, { mode: "ambiguous" }),
      /row の中の部品にだけ/,
    );
  });
}

test("深い入れ子の奥の row の部品に不正な値があっても、描画前に止まる", () => {
  assert.throws(
    () =>
      renderDocument({
        blocks: [{ box: [{ row: [{ lines: ["a"], align: "bottom" }] }] }],
      }),
    /"top".*"middle"/,
    "box の中の row",
  );
  assert.throws(
    () =>
      renderDocument({
        blocks: [
          {
            loop: {
              blocks: [{ row: [{ lines: ["a"], align: "bottom" }] }, part("b")],
              back: 1,
            },
          },
        ],
      }),
    /"top".*"middle"/,
    "loop の中の row",
  );
});

test("異体字セレクタは、どのモードでも、範囲の端まで、幅が決まらない字として弾く", () => {
  for (const point of [0xfe00, 0xfe0e, 0xfe0f, 0xe0100, 0xe01ef]) {
    const char = String.fromCodePoint(point);
    for (const mode of [undefined, "strict", "ambiguous"]) {
      assert.equal(
        characterWidth(char, mode),
        undefined,
        `U+${point.toString(16).toUpperCase()} ${mode}`,
      );
    }
  }
});

test("異体字セレクタの範囲のすぐ外の字は巻き込まれない", () => {
  for (const mode of [undefined, "ambiguous"]) {
    assert.equal(characterWidth("\u{FE10}", mode), 2, `U+FE10 は Wide ${mode}`);
  }
});

test("異体字セレクタが入った文字列は、土台が何でも、どちらのモードでも止まる", () => {
  for (const text of [
    "1\u{FE0F} あ",
    "1\u{FE0F}",
    "#\u{FE0F}",
    "①\u{FE0F}",
    "あ\u{FE0F}",
    "a\u{E0100}b",
    "\u{FE0F}",
    "1\u{FE0F}\u{20E3}",
  ]) {
    for (const mode of [undefined, "strict", "ambiguous"]) {
      assert.throws(
        () => displayWidth(text, mode),
        /端末によって幅が変わる字/,
        `${Array.from(text, (char) => `U+${char.codePointAt(0).toString(16).toUpperCase()}`).join(" ")} ${mode}`,
      );
    }
  }
});

test("図に異体字セレクタが入っていれば、ambiguous でも strict でも図を組まずに止まる", () => {
  const doc = { blocks: [{ bar: "1\u{FE0F} あ" }, { bar: "1 あ" }] };
  assert.throws(
    () => renderDocument(doc, { mode: "ambiguous" }),
    /端末によって幅が変わる字/,
  );
  assert.throws(
    () => renderDocument(doc, { mode: "strict" }),
    /端末によって幅が変わる字/,
  );
});

test("異体字セレクタの無い図は、ambiguous でも strict でも組めて右端がそろう", () => {
  for (const mode of ["ambiguous", "strict"]) {
    const lines = renderDocument(
      { blocks: [{ bar: "1 あ" }, { bar: "1 あ" }] },
      { mode },
    ).filter((text) => text !== "");
    assert.equal(lines.length, 6, mode);
    assert.equal(
      new Set(lines.map((text) => displayWidth(text, mode))).size,
      1,
      mode,
    );
  }
});

test("U+0300〜U+036F の結合用アクセント記号は、どのモードでも、幅が決まらない字として弾く", () => {
  for (const point of [0x0300, 0x0301, 0x036f]) {
    const char = String.fromCodePoint(point);
    for (const mode of [undefined, "strict", "ambiguous"]) {
      assert.equal(
        characterWidth(char, mode),
        undefined,
        `U+${point.toString(16).toUpperCase()} ${mode}`,
      );
    }
  }
});

test("幅が Wide の結合文字は、strict でも ambiguous でも 2 のまま", () => {
  for (const point of [0x3099, 0x302a]) {
    const char = String.fromCodePoint(point);
    for (const mode of ["strict", "ambiguous"]) {
      assert.equal(
        characterWidth(char, mode),
        2,
        `U+${point.toString(16).toUpperCase()} ${mode}`,
      );
    }
  }
});

test("é（1 字）は、ambiguous では 1 のまま、既定と strict では今までどおり弾く", () => {
  assert.equal(characterWidth("\u{E9}", "ambiguous"), 1);
  for (const mode of [undefined, "strict"]) {
    assert.equal(characterWidth("\u{E9}", mode), undefined, `${mode}`);
  }
});

test("結合用アクセント記号が入った文字列は、土台が無くても、どのモードでも止まる", () => {
  for (const text of ["e\u{301} あ", "\u{300}"]) {
    for (const mode of [undefined, "strict", "ambiguous"]) {
      assert.throws(
        () => displayWidth(text, mode),
        /端末によって幅が変わる字/,
        `${Array.from(text, (char) => `U+${char.codePointAt(0).toString(16).toUpperCase()}`).join(" ")} ${mode}`,
      );
    }
  }
});

test("U+00AD は、引数なしでも strict でも ambiguous でも幅が決まらない", () => {
  for (const mode of [undefined, "strict", "ambiguous"]) {
    assert.equal(characterWidth("\u{AD}", mode), undefined, `${mode}`);
  }
});

test("U+00AD を含む文字列は、引数なしでも strict でも ambiguous でも幅を数える前に止まる", () => {
  for (const mode of [undefined, "strict", "ambiguous"]) {
    assert.throws(
      () => displayWidth("a\u{AD}b", mode),
      /端末によって幅が変わる字/,
      `${mode}`,
    );
  }
});

test("U+00AD を含む図は、ambiguous でも strict でも組まずに止まる", () => {
  const doc = { blocks: [{ bar: "a\u{AD}b" }] };
  for (const mode of ["ambiguous", "strict"]) {
    assert.throws(
      () => renderDocument(doc, { mode }),
      /端末によって幅が変わる字/,
      mode,
    );
  }
});

test("U+00AD の無い図は、ambiguous でも空行を除いた各行の右端がそろう", () => {
  const lines = renderDocument(
    { blocks: [{ bar: "ab" }, { bar: "ab" }] },
    { mode: "ambiguous" },
  ).filter((text) => text !== "");
  assertSameWidth(lines);
});

test("U+3164 と U+FFA0 は、引数なしでも strict でも ambiguous でも幅が決まらない", () => {
  for (const char of ["\u{3164}", "\u{FFA0}"]) {
    assert.equal(characterWidth(char), undefined);
    assert.equal(characterWidth(char, "strict"), undefined);
    assert.equal(characterWidth(char, "ambiguous"), undefined);
  }
});

test("U+1100 と U+3000 は 2、U+FF61 と U+FF71 は 1 のまま", () => {
  for (const [char, width] of [
    ["\u{1100}", 2],
    ["\u{3000}", 2],
    ["\u{FF61}", 1],
    ["\u{FF71}", 1],
  ]) {
    assert.equal(characterWidth(char), width);
    assert.equal(characterWidth(char, "strict"), width);
    assert.equal(characterWidth(char, "ambiguous"), width);
  }
});

test("U+3164 と U+FFA0 を含む文字列は、引数なしでも strict でも ambiguous でも幅を数える前に止まる", () => {
  for (const text of ["a\u{3164}b", "a\u{FFA0}b"]) {
    assert.throws(() => displayWidth(text), /端末によって幅が変わる字/);
    assert.throws(
      () => displayWidth(text, "strict"),
      /端末によって幅が変わる字/,
    );
    assert.throws(
      () => displayWidth(text, "ambiguous"),
      /端末によって幅が変わる字/,
    );
  }
});

test("U+3164 と U+FFA0 を含む図は、ambiguous でも strict でも組まずに止まる", () => {
  for (const bar of ["a\u{3164}b", "a\u{FFA0}b"]) {
    const doc = { blocks: [{ bar }] };
    for (const mode of ["ambiguous", "strict"]) {
      assert.throws(
        () => renderDocument(doc, { mode }),
        /端末によって幅が変わる字/,
        mode,
      );
    }
  }
});

test("U+3164 も U+FFA0 も無い図は、ambiguous でも空行を除いた各行の右端がそろう", () => {
  const lines = renderDocument(
    { blocks: [{ bar: "a\u{1100}b" }, { bar: "a\u{1100}b" }] },
    { mode: "ambiguous" },
  ).filter((text) => text !== "");
  assertSameWidth(lines);
});

test("曖昧幅の通常の字と罫線は、ambiguous でも 1 のまま", () => {
  assert.equal(characterWidth("\u{AE}", "ambiguous"), 1);
  assert.equal(characterWidth("\u{2500}", "ambiguous"), 1);
  assert.equal(characterWidth("\u{E9}", "ambiguous"), 1);
});

test("U+00AC は、引数なしでも ambiguous でも 1 のまま", () => {
  assert.equal(characterWidth("\u{AC}"), 1);
  assert.equal(characterWidth("\u{AC}", "ambiguous"), 1);
});

test("wide の字は、どちらのモードでも 2 のまま", () => {
  assert.equal(characterWidth("\u{115F}", "ambiguous"), 2);
  assert.equal(characterWidth("\u{115F}", "strict"), 2);
  assert.equal(characterWidth("\u{3099}", "ambiguous"), 2);
  assert.equal(characterWidth("\u{3099}", "strict"), 2);
});

test("結合文字の U+0301 は、どちらのモードでも幅が決まらない", () => {
  assert.equal(characterWidth("\u{301}", "ambiguous"), undefined);
  assert.equal(characterWidth("\u{301}", "strict"), undefined);
});

function safeEmojiList() {
  const found = [];
  for (let codePoint = 0; codePoint <= 0x10ffff; codePoint += 1) {
    if (codePoint >= 0xd800 && codePoint <= 0xdfff) {
      continue;
    }
    const character = String.fromCodePoint(codePoint);
    if (!/\p{Extended_Pictographic}/u.test(character)) {
      continue;
    }
    if (characterWidth(character, "ambiguous") === 2) {
      found.push(character);
    }
  }
  return found.join("");
}

test("aa の説明文の通る絵文字は、幅 2 の絵文字らしい字と一致する", () => {
  const skillPath = join(
    dirname(fileURLToPath(import.meta.url)),
    "../skills/aa/SKILL.md",
  );
  const skill = readFileSync(skillPath, "utf8");
  const marker = skill.match(/通る絵文字（幅 2）:\n\n```\n([\s\S]*?)\n```/);
  assert.notEqual(marker, null);
  const listed = [...marker[1].replaceAll("\n", "")].join("");
  assert.equal(listed, safeEmojiList());
});
