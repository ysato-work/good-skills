import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { displayWidth } from "./box.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "box.mjs");
const run = (input, args = []) =>
  execFileSync("node", [script, ...args], { input, encoding: "utf8" });
const runFail = (input, args = []) => {
  try {
    run(input, args);
  } catch (error) {
    return error;
  }

  throw new Error("止まるはずが止まらなかった");
};

test('木の "style" を省くと止まる', () => {
  const error = runFail(
    JSON.stringify({
      blocks: [{ tree: { label: "親", children: [{ label: "子" }] } }],
    }),
  );
  assert.equal(error.status, 1);
  assert.equal(error.stderr.includes('"style" が要ります'), true);
});

test("JSON が壊れていれば、日本語の 1 行で止まる", () => {
  const error = runFail("{blocks: [");
  assert.equal(error.status, 1);
  assert.equal(
    error.stderr
      .split("\n")
      .some((line) => line.includes("入力の JSON を読めませんでした:")),
    true,
  );
  assert.equal(
    /\n\s+at /.test(error.stderr),
    false,
    "スタックトレースを出さない",
  );
});

test("ファイルが無ければ、日本語の 1 行で止まる", () => {
  const error = runFail("", ["no-such-file.json"]);
  assert.equal(error.status, 1);
  assert.equal(error.stderr.includes("入力の JSON を読めませんでした:"), true);
});

test("JSON が null なら、入力の形を案内して止まる", () => {
  const error = runFail("null");
  assert.equal(error.status, 1);
  assert.equal(
    error.stderr.includes(
      '入力の形が分かりません。{"blocks": [...]} の形にしてください。',
    ),
    true,
  );
});

test("罫線の名前が違えば止まる", () => {
  const error = runFail(
    JSON.stringify({ blocks: [{ box: [{ lines: ["あ"] }], line: "dotted" }] }),
  );
  assert.equal(error.status, 1);
  assert.equal(error.stderr.includes("/blocks/0/line"), true);
  assert.equal(error.stderr.includes('"ascii","light","heavy","double"'), true);
});

test("rule を row の中に置いても、正しいメッセージで止まる", () => {
  const error = runFail(
    JSON.stringify({ blocks: [{ row: [{ rule: true }, { lines: ["あ"] }] }] }),
  );
  assert.equal(error.status, 1);
  assert.equal(error.stderr.includes("rule は box の中だけで使えます。"), true);
});

test("木の枝を文字で書いた JSON は、日本語の 1 行で止まる", () => {
  const error = runFail(
    JSON.stringify({
      blocks: [{ tree: { label: "親", children: ["兄", "弟"] }, style: "box" }],
    }),
  );
  assert.equal(error.status, 1);
  assert.equal(
    error.stderr.includes("TypeError"),
    false,
    "生の TypeError を出さない",
  );
  assert.equal(error.stderr.includes("tree"), true);
});

test("blocks が並びでなければ、日本語の 1 行で止まる", () => {
  const first = runFail(JSON.stringify({ blocks: 5 }));
  assert.equal(first.status, 1);
  assert.equal(
    first.stderr.includes("TypeError"),
    false,
    "生の TypeError を出さない",
  );
  assert.equal(first.stderr.includes("/blocks: 型が違います"), true);

  const second = runFail(JSON.stringify({ blocks: { lines: ["x"] } }));
  assert.equal(second.status, 1);
  assert.equal(second.stderr.includes("TypeError"), false);
});

test("row の gap が 0 以上の整数でなければ止まる", () => {
  const error = runFail(
    JSON.stringify({
      blocks: [{ row: [{ lines: ["あ"] }, { lines: ["い"] }], gap: "幅" }],
    }),
  );
  assert.equal(error.status, 1);
  assert.equal(error.stderr.includes("gap"), true);
});

test("gap を省いた row は今までどおり組める", () => {
  const out = run(
    JSON.stringify({
      blocks: [{ row: [{ lines: ["あ"] }, { lines: ["い"] }] }],
    }),
  );
  assert.equal(out.trimEnd().split("\n").length, 1, "1 行の横並び");
});

test("標準入力の JSON から図を出す", () => {
  const out = run(
    JSON.stringify({ blocks: [{ box: [{ lines: ["日本語 🧹", "ascii"] }] }] }),
  );
  const lines = out.trimEnd().split("\n");
  assert.equal(lines.length, 4);
  assert.equal(lines[1].includes("日本語 🧹"), true);
  assert.match(lines[0], /^┌─+┐$/, "既定の罫線は light");
});

test("既定では、曖昧幅の字は通る", () => {
  const out = run(JSON.stringify({ blocks: [{ lines: ["① と →"] }] }));
  assert.equal(out.trimEnd(), "① と →");
});

test("strict では、端末まかせの字を挙げて止まる", () => {
  assert.throws(
    () =>
      run(JSON.stringify({ blocks: [{ lines: ["① と → と 🏷"] }] }), [
        "--mode=strict",
      ]),
    (error) =>
      /** @type {any} */ (error).status === 1 &&
      /** @type {any} */ (error).stderr.includes("U+2460") &&
      /** @type {any} */ (error).stderr.includes("U+2192") &&
      /** @type {any} */ (error).stderr.includes("U+1F3F7"),
  );
});

test("ambiguous でも Neutral の字は止まる", () => {
  assert.throws(
    () => run(JSON.stringify({ blocks: [{ lines: ["① と 🏷"] }] })),
    (error) =>
      /** @type {any} */ (error).status === 1 &&
      /** @type {any} */ (error).stderr.includes("U+1F3F7") &&
      !(/** @type {any} */ (error).stderr.includes("U+2460")),
  );
});

test("モードの指定が分からなければ止まる", () => {
  assert.throws(
    () =>
      run(JSON.stringify({ blocks: [{ lines: ["あ"] }] }), ["--mode=loose"]),
    (error) => /** @type {any} */ (error).status === 1,
  );
});

test("引数のファイルから読める", () => {
  const path = join(mkdtempSync(join(tmpdir(), "box-cli-")), "in.json");
  writeFileSync(
    path,
    JSON.stringify({ blocks: [{ box: [{ lines: ["あ"] }] }], line: "ascii" }),
  );
  const out = execFileSync("node", [script, path], { encoding: "utf8" });
  assert.equal(out.trimEnd(), "+----+\n| あ |\n+----+");
});

test("row の中の部品の align が不正なら、日本語で止まる。標準出力は空", () => {
  const error = runFail(
    JSON.stringify({ blocks: [{ row: [{ lines: ["a"], align: "bottom" }] }] }),
  );
  assert.equal(error.status, 1);
  assert.equal(error.stderr.includes('"top"'), true);
  assert.equal(error.stdout, "");
});

test("異体字セレクタ付きの字は、既定でも strict でも ambiguous でも止まる。標準出力は空", () => {
  for (const args of [[], ["--mode=strict"], ["--mode=ambiguous"]]) {
    const label = args.join(" ") || "既定";
    const error = runFail(
      JSON.stringify({ blocks: [{ bar: "1\u{FE0F} あ" }, { bar: "1 あ" }] }),
      args,
    );
    assert.equal(error.status, 1, label);
    assert.equal(error.stderr.includes("U+FE0F"), true, label);
    assert.equal(error.stdout, "", label);
  }
});

test("異体字セレクタが複数あれば、追加面のものも含めて全部挙げて止まる", () => {
  const error = runFail(
    JSON.stringify({
      blocks: [{ lines: ["1\u{FE0F} と \u{FE00} a\u{E0100}b"] }],
    }),
  );
  assert.equal(error.status, 1);
  for (const code of ["U+FE0F", "U+FE00", "U+E0100"]) {
    assert.equal(error.stderr.includes(code), true, code);
  }
});

test("異体字セレクタの無い入力は、既定でも strict でも今までどおり図が出る", () => {
  for (const args of [[], ["--mode=strict"]]) {
    const out = run(
      JSON.stringify({ blocks: [{ bar: "1 あ" }, { bar: "1 あ" }] }),
      args,
    );
    assert.equal(out.includes("1 あ"), true, args.join(" ") || "既定");
  }
});

test("結合用アクセント記号付きの字は、既定でも strict でも ambiguous でも止まる。標準出力は空", () => {
  for (const args of [[], ["--mode=strict"], ["--mode=ambiguous"]]) {
    const label = args.join(" ") || "既定";
    const error = runFail(
      JSON.stringify({ blocks: [{ bar: "e\u{301} あ" }] }),
      args,
    );
    assert.equal(error.status, 1, label);
    assert.equal(error.stderr.includes("U+301"), true, label);
    assert.equal(error.stdout, "", label);
  }
});

test("字下げの木に above を書くと、終了コード 1 で止まり、標準出力は空", () => {
  const error = runFail(
    JSON.stringify({
      blocks: [
        {
          tree: {
            label: "親",
            above: [{ label: "兄" }],
            children: [{ label: "子" }],
          },
          style: "indent",
        },
      ],
    }),
  );
  assert.equal(error.status, 1);
  assert.equal(
    error.stderr.includes(
      '"above" は、"style": "box" の木の、いちばん上の親にだけ',
    ),
    true,
  );
  assert.equal(error.stdout, "");
});

test("1 つの節に below と children の両方を書くと、終了コード 1 で止まる", () => {
  const error = runFail(
    JSON.stringify({
      blocks: [
        {
          tree: {
            label: "親",
            below: [{ label: "子1" }],
            children: [{ label: "子2" }],
          },
          style: "indent",
        },
      ],
    }),
  );
  assert.equal(error.status, 1);
  assert.equal(error.stderr.includes("below と children の両方"), true);
  assert.equal(error.stdout, "");
});

const runBoth = (input, args = []) => {
  const result = spawnSync("node", [script, ...args], {
    input,
    encoding: "utf8",
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
};
const hasNumber = (text, number) =>
  new RegExp(`(?<![\\d-])${number}(?!\\d)`).test(text);
const hasNegative = (text, number) =>
  new RegExp(`(?<!\\d)-${number}(?!\\d)`).test(text);
const maxWidth = (stdout, mode = "ambiguous") =>
  Math.max(...stdout.split("\n").map((line) => displayWidth(line, mode)));
const abcBox = JSON.stringify({ blocks: [{ box: [{ lines: ["abc"] }] }] });
const wideBox = JSON.stringify({
  blocks: [{ lines: ["ああああああああああ"] }],
});
const stderrLines = (stderr) => stderr.replace(/\n$/, "").split("\n");

test("T138-25: --columns=100 で、余白の行が標準エラーに 1 行だけ出て、標準出力には混ざらない", () => {
  const { status, stdout, stderr } = runBoth(abcBox, ["--columns=100"]);
  assert.equal(status, 0);
  const lines = stderrLines(stderr);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].startsWith("余白:"), true);
  assert.equal(hasNumber(lines[0], 100 - maxWidth(stdout)), true);
  assert.equal(lines[0].includes("収まる"), true);
  assert.equal(
    stdout.split("\n").some((line) => line.startsWith("余白:")),
    false,
  );
  assert.equal(/[+|─│┌└]/.test(stderr), false, "標準エラーに図を混ぜない");
});

test("T138-26: 全角の字を 2 桁と数えて、余白がちょうど 4 なら収まる", () => {
  const probe = runBoth(wideBox, ["--columns=1000"]);
  const width = maxWidth(probe.stdout);
  const wideLine = probe.stdout.split("\n").find((line) => line.includes("あ"));
  assert.equal(displayWidth(wideLine) > wideLine.length, true);
  const { status, stderr } = runBoth(wideBox, [`--columns=${width + 4}`]);
  assert.equal(status, 0);
  assert.equal(hasNumber(stderr, 4), true);
  assert.equal(stderr.includes("収まる"), true);
  assert.equal(stderr.includes("収まらない"), false);
});

test("T138-27: 全角の字を 2 桁と数えて、余白が 3 なら収まらない", () => {
  const width = maxWidth(runBoth(wideBox, ["--columns=1000"]).stdout);
  const { status, stderr } = runBoth(wideBox, [`--columns=${width + 3}`]);
  assert.equal(status, 0);
  assert.equal(hasNumber(stderr, 3), true);
  assert.equal(stderr.includes("収まらない"), true);
});

test("T138-28: 図が端末より広くても終了コードは 0 で、負の余白と収まらないを言い、図は出る", () => {
  const { status, stdout, stderr } = runBoth(wideBox, ["--columns=10"]);
  assert.equal(status, 0);
  const width = maxWidth(stdout);
  assert.equal(width > 10, true);
  assert.equal(stderr.includes("余白:"), true);
  assert.equal(hasNegative(stderr, width - 10), true);
  assert.equal(stderr.includes("収まらない"), true);
  assert.equal(stdout.includes("ああああああああああ"), true);
});

test("T138-29: 標準出力は --columns の有無や値で 1 バイトも変わらない", () => {
  const none = runBoth(wideBox).stdout;
  assert.equal(none === "", false);
  assert.equal(runBoth(wideBox, ["--columns=100"]).stdout, none);
  assert.equal(runBoth(wideBox, ["--columns=10"]).stdout, none);
});

test("T138-30: --columns なしでも、余白の行が標準エラーに 1 行出る", () => {
  const { status, stdout, stderr } = runBoth(abcBox);
  assert.equal(status, 0);
  const lines = stderrLines(stderr);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].startsWith("余白:"), true);
  assert.equal(
    stdout.split("\n").some((line) => line.startsWith("余白:")),
    false,
  );
});

for (const [id, value] of [
  ["T138-31", "abc"],
  ["T138-32", "0"],
  ["T138-33", "-5"],
  ["T138-34", ""],
  ["T138-35", "10.5"],
  ["T138-36", "10abc"],
]) {
  test(`${id}: --columns=${value} は日本語の 1 行で止まり、標準出力は空`, () => {
    const { status, stdout, stderr } = runBoth(abcBox, [`--columns=${value}`]);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.equal(stderrLines(stderr).length, 1);
    assert.equal(/[぀-ヿ一-鿿]/.test(stderr), true, "日本語で書く");
    assert.equal(/^\s+at /m.test(stderr), false, "スタックトレースを出さない");
  });
}

test("T138-37: 先頭ゼロ付きの --columns=0100 は 100 として読む", () => {
  const { status, stdout, stderr } = runBoth(abcBox, ["--columns=0100"]);
  assert.equal(status, 0);
  assert.equal(hasNumber(stderr, 100 - maxWidth(stdout)), true);
});

test("T138-38: --columns=1000000 でも余白を出す", () => {
  const { status, stdout, stderr } = runBoth(abcBox, ["--columns=1000000"]);
  assert.equal(status, 0);
  assert.equal(hasNumber(stderr, 1000000 - maxWidth(stdout)), true);
  assert.equal(stderr.includes("収まる"), true);
});

test("T138-39: 安全な整数を超える --columns は、日本語の 1 行で止まり、標準出力は空", () => {
  const { status, stdout, stderr } = runBoth(abcBox, [
    "--columns=99999999999999999999",
  ]);
  assert.equal(status, 1);
  assert.equal(stdout, "");
  assert.equal(stderrLines(stderr).length, 1);
  assert.equal(/^\s+at /m.test(stderr), false);
  assert.equal(stderr.includes("NaN"), false);
  assert.equal(stderr.includes("Infinity"), false);
});

test("T138-40: --mode=strict と --columns を同時に使える", () => {
  const input = JSON.stringify({ blocks: [{ box: [{ lines: ["あ"] }] }] });
  const { status, stdout, stderr } = runBoth(input, [
    "--mode=strict",
    "--columns=100",
  ]);
  assert.equal(status, 0);
  assert.equal(hasNumber(stderr, 100 - maxWidth(stdout, "strict")), true);
  assert.equal(stderr.includes("収まる"), true);
});

test("T138-41: --mode=ambiguous では、曖昧幅の字を 1 桁と数えた幅から余白を出す", () => {
  const input = JSON.stringify({
    blocks: [{ box: [{ lines: ["① あ"] }] }],
    line: "light",
  });
  const { status, stdout, stderr } = runBoth(input, [
    "--mode=ambiguous",
    "--columns=100",
  ]);
  assert.equal(status, 0);
  assert.equal(hasNumber(stderr, 100 - maxWidth(stdout, "ambiguous")), true);
});

test("T138-42: JSON ファイルを引数で渡しても --columns が効き、標準出力は標準入力のときと同じ", () => {
  const file = join(mkdtempSync(join(tmpdir(), "box-cli-")), "in.json");
  writeFileSync(file, abcBox);
  const { status, stdout, stderr } = runBoth("", ["--columns=100", file]);
  assert.equal(status, 0);
  assert.equal(stderr.includes("余白:"), true);
  assert.equal(hasNumber(stderr, 100 - maxWidth(stdout)), true);
  assert.equal(stdout, runBoth(abcBox, ["--columns=100"]).stdout);
});

test("U+00AD を含む入力は、既定でも strict でも ambiguous でも止まり、標準エラーは U+AD。標準出力は空", () => {
  const input = JSON.stringify({ blocks: [{ bar: "a\u{AD}b" }] });
  for (const args of [[], ["--mode=strict"], ["--mode=ambiguous"]]) {
    const label = args.join(" ") || "既定";
    const error = runFail(input, args);
    assert.equal(error.status, 1, label);
    assert.equal(error.stderr.includes("U+AD"), true, label);
    assert.equal(error.stdout, "", label);
  }
});

test("U+3164 と U+FFA0 を含む入力は、既定でも strict でも ambiguous でも止まり、標準エラーは符号位置。標準出力は空", () => {
  for (const [bar, code] of [
    ["a\u{3164}b", "U+3164"],
    ["a\u{FFA0}b", "U+FFA0"],
  ]) {
    const input = JSON.stringify({ blocks: [{ bar }] });
    for (const args of [[], ["--mode=strict"], ["--mode=ambiguous"]]) {
      const label = `${code} ${args.join(" ") || "既定"}`;
      const error = runFail(input, args);
      assert.equal(error.status, 1, label);
      assert.equal(error.stderr.includes(code), true, label);
      assert.equal(error.stdout, "", label);
    }
  }
});
