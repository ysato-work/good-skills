import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const withoutTrailingNewlines = (text) => text.replace(/\n+$/, "");

// 「## 部品」の節の、details の中にある json のブロックを取り出す。
// 取り出せなければ止める。見つからないまま素通りさせると、テストが無いのと同じになる。
function readEmbeddedSchema(skillText) {
  const section = skillText
    .split(/^## /m)
    .find((part) => part.split("\n")[0] === "部品");
  if (section === undefined) {
    throw new Error("SKILL.md に「## 部品」の節がありません。");
  }

  const details = section.match(
    /<details>\n<summary>JSON Schema<\/summary>\n\n```json\n([\s\S]*?)\n```\n\n<\/details>/,
  );
  if (details === null) {
    throw new Error(
      "「## 部品」の節に、details の中の json のブロックがありません。",
    );
  }

  return details[1];
}

test("スキル定義書に貼った JSON Schema は、lib/box-schema.json と一字一句同じ", () => {
  const embedded = readEmbeddedSchema(
    readFileSync(join(root, "skills", "aa", "SKILL.md"), "utf8"),
  );
  const source = readFileSync(join(root, "lib", "box-schema.json"), "utf8");
  assert.equal(
    withoutTrailingNewlines(embedded),
    withoutTrailingNewlines(source),
    "スキル定義書の JSON Schema が lib/box-schema.json とずれています。box-schema.json の中身を、SKILL.md の「## 部品」の details の中へ貼り直してください。",
  );
});

test("lib/box-schema.json は JSON として読める", () => {
  assert.doesNotThrow(() =>
    JSON.parse(readFileSync(join(root, "lib", "box-schema.json"), "utf8")),
  );
});
