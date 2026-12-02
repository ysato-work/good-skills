import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const skillPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "skills",
  "aa",
  "SKILL.md",
);

function readSection(text) {
  const start = text.search(/^## 図の作り方$/m);
  if (start === -1) {
    throw new Error("SKILL.md に「## 図の作り方」の節がありません。");
  }

  const rest = text.slice(start + "## 図の作り方".length);
  const next = rest.search(/^## /m);
  return next === -1 ? rest : rest.slice(0, next);
}

const section = readSection(readFileSync(skillPath, "utf8"));

test("T138-43: 図の作り方の節に、余白: の行は図ではないので貼らないと書いてある", () => {
  assert.equal(section.includes("余白:"), true);
  assert.equal(section.includes("貼らない"), true);
});

test("T138-44: 図の作り方の節に、収まらないと出たときの手順（2 回まで）が書いてある", () => {
  assert.equal(section.includes("収まらない"), true);
  assert.equal(section.includes("2 回まで"), true);
});

test("T138-45: 図の作り方の節に、分かりませんと出たときは描き直さないと書いてある", () => {
  assert.equal(section.includes("分かりません"), true);
  assert.equal(section.includes("描き直さない"), true);
});
