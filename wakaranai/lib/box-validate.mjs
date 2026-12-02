// 入力の JSON を box-schema.json で検査する。検査器は取り込んだ @cfworker/json-schema（lib/json-schema/、MIT）。
import { readFileSync } from "node:fs";
import { Validator } from "./json-schema/index.js";

const schema = JSON.parse(
  readFileSync(new URL("./box-schema.json", import.meta.url), "utf8"),
);
const validator = new Validator(schema, "2020-12", false);

const PART_KEYS = [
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
const TREE_BRANCHES = 2;
const NOISE_KEYWORDS = new Set(["$ref", "properties", "items", "false"]);

// oneOf は全部の枝の失敗を並べる。書き手が選んでいない枝（部品のキーが無い枝、style の値が合わない枝）の失敗は、読む側には邪魔なので捨てる。
function deadBranches(errors) {
  const dead = [];
  for (const error of errors) {
    const required = error.keywordLocation.match(
      /^(.*\/oneOf\/\d+)(?:\/\$ref)?\/required$/,
    );
    const missing = error.error.match(/required property "(.+)"/)?.[1];
    if (required && PART_KEYS.includes(missing)) {
      dead.push(`${required[1]}/`);
    }
  }

  // tree の枝は 2 つ（indent と box）。style の値が片方の枝にだけ合うなら、合わなかった枝は書き手が選んでいない枝である。どちらにも合わないときは、style の値が間違っているので、残す。
  const styles = errors.filter((error) =>
    /\/oneOf\/\d+\/properties\/style\/const$/.test(error.keywordLocation),
  );
  for (const error of styles) {
    const siblings = styles.filter(
      (other) => other.instanceLocation === error.instanceLocation,
    );
    if (siblings.length < TREE_BRANCHES) {
      dead.push(
        `${error.keywordLocation.replace(/properties\/style\/const$/, "")}`,
      );
    }
  }

  return dead;
}

function pickErrors(errors) {
  const dead = deadBranches(errors);
  const alive = errors.filter(
    (error) =>
      !NOISE_KEYWORDS.has(error.keyword) &&
      !dead.some((prefix) => error.keywordLocation.startsWith(prefix)),
  );
  // 失敗した枝の下では、その枝が読むはずだったキーも「書けない」と並ぶ。本当の原因は、より深い場所にある失敗なので、並びは捨てる。
  const direct = alive.filter((error) => {
    const property = error.error.match(/^Property "(.+)" does not match/)?.[1];
    const others = alive.filter(
      (other) => other !== error && other.keyword !== "oneOf",
    );
    if (error.keyword === "additionalProperties" && property !== undefined) {
      return !others.some((other) =>
        other.instanceLocation.startsWith(
          `${error.instanceLocation}/${property}`,
        ),
      );
    }

    if (error.keyword === "unevaluatedProperties") {
      return !alive.some(
        (other) =>
          other !== error &&
          (other.instanceLocation.startsWith(`${error.instanceLocation}/`) ||
            (other.instanceLocation === error.instanceLocation &&
              other.keyword !== "unevaluatedProperties" &&
              other.keyword !== "oneOf")),
      );
    }

    return true;
  });
  const leaves = direct.filter(
    (error) => error.keyword !== "oneOf" || error.error.includes("2 matches"),
  );
  return leaves.length > 0 ? leaves : direct;
}

function valueAt(document, location) {
  return location
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean)
    .reduce((value, key) => value?.[key], document);
}

function describe(error, document) {
  const place = error.instanceLocation.replace(/^#/, "") || "/";
  const property = error.error.match(/^Property "(.+)" does not match/)?.[1];
  if (property === "rule") {
    return `${place}: ${unknownPart({ rule: true })}`;
  }

  if (property === "align") {
    return `${place}: "align" は row の中の部品にだけ書けます`;
  }

  if (property === "above") {
    return `${place}: "above" は、"style": "box" の木の、いちばん上の親にだけ書けます。字下げの木や、子の節には書けません`;
  }

  if (
    property !== undefined &&
    (error.keyword === "unevaluatedProperties" ||
      error.keyword === "additionalProperties")
  ) {
    return `${place}: "${property}" は、この場所には書けません`;
  }

  const missing = error.error.match(/required property "(.+)"/)?.[1];
  if (missing !== undefined) {
    return `${place}: "${missing}" が要ります`;
  }

  if (error.keyword === "oneOf") {
    return error.error.includes("2 matches")
      ? `${place}: 部品が 2 つ以上あります。1 つのブロックに書ける部品は 1 つだけです`
      : `${place}: ${unknownPart(valueAt(document, error.instanceLocation))}`;
  }

  return `${place}: ${describeOther(error)}`;
}

function unknownPart(value) {
  if (value !== null && typeof value === "object" && "rule" in value) {
    return "rule は box の中だけで使えます。stack を挟んでもかまいません。row の中や、箱の外には置けません";
  }

  return `部品のキーが分かりません。${PART_KEYS.filter((key) => key !== "rule").join(" ")} のどれかを 1 つ書いてください`;
}

function describeOther(error) {
  const expected = error.error.match(/Expected "(.+)"/)?.[1];
  if (error.keyword === "type" && expected !== undefined) {
    return `型が違います。${expected} にしてください`;
  }

  if (error.keyword === "enum") {
    return `書ける値は ${error.error.match(/\[(.+)\]/)?.[1] ?? "決まっています"} のどれかです`;
  }

  if (
    error.keyword === "const" &&
    error.keywordLocation.endsWith("/properties/style/const")
  ) {
    return '"style" には "indent" か "box" のどちらかを書いてください';
  }

  if (error.keyword === "minItems") {
    return "空にはできません";
  }

  if (error.keyword === "not") {
    return "below と children の両方は書けません。同じ意味なので、どちらか一方にしてください";
  }

  return error.error;
}

// 合えば null、合わなければ、直し方が分かる日本語のメッセージを返す。
export function checkDocument(document) {
  const result = validator.validate(document);
  if (result.valid) {
    return null;
  }

  const lines = [
    ...new Set(
      pickErrors(result.errors).map((error) => describe(error, document)),
    ),
  ];
  return [
    "入力の JSON が、スキル定義書の JSON Schema に合いません。",
    ...lines.map((line) => `  ${line}`),
  ].join("\n");
}
