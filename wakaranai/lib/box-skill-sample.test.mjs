import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderDocument } from "./box.mjs";

const skillPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "skills",
  "aa",
  "SKILL.md",
);
const lines = (text) => text.split("\n").map((line) => line.trimEnd());

// 「## 見本」の節から、json のフェンスと、その次に来るフェンスを取り出す。
// 取り出せなければ止める。見つからないまま素通りさせると、テストが無いのと同じになる。
function readSample(text) {
  // 1 行目が「見本」と完全一致する節だけを見る。前方一致だと「見本の作り方」のような節を拾う。
  const section = text
    .split(/^## /m)
    .find((part) => part.split("\n")[0] === "見本");
  if (section === undefined) {
    throw new Error("SKILL.md に「## 見本」の節がありません。");
  }

  const fences = [...section.matchAll(/```(json)?\n([\s\S]*?)```/g)];
  const index = fences.findIndex((fence) => fence[1] === "json");
  if (index === -1 || fences[index + 1] === undefined) {
    throw new Error(
      "「## 見本」の節に、json のブロックと図のブロックがこの順でそろっていません。",
    );
  }

  return {
    document: JSON.parse(fences[index][2]),
    figure: fences[index + 1][2].replace(/\n$/, ""),
  };
}

// 部品のキーだけを集める。入れ子の中に現れる部品以外のキー（line, blocks, children など）は無視する。
const parts = [
  "lines",
  "bar",
  "box",
  "row",
  "stack",
  "rule",
  "table",
  "tree",
  "loop",
];

function collectKeys(value, into) {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, into);
  } else if (value !== null && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      into.add(key);
      collectKeys(child, into);
    }
  }
}

test("見本は、貼ってある図のとおりに出る。部品を全部使っている", () => {
  const text = readFileSync(skillPath, "utf8");
  const { document, figure } = readSample(text);

  const keys = new Set();
  collectKeys(document, keys);
  const missing = parts.filter((part) => !keys.has(part));
  assert.deepEqual(missing, [], "見本に使われていない部品");

  assert.deepEqual(lines(renderDocument(document).join("\n")), lines(figure));
});
