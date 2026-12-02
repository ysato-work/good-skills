import { test as nodeTest } from "node:test";
import { gitTest, gitSpawn } from "../test/git-fixture.mjs";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const test = gitTest(nodeTest);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const evalsDir = join(repoRoot, "wakaranai", "evals");
const skillsDir = join(repoRoot, "wakaranai", "skills");

const PROMPT_KEYS = [
  "schema_version",
  "name",
  "description",
  "tags",
  "plugins",
  "runs",
  "expected_outcome",
  "model",
  "max_turns",
  "timeout_seconds",
  "allowed_tools",
  "append_system_prompt",
  "env",
];
const GRADER_KEYS = [
  "type",
  "weight",
  "arm",
  "tool",
  "input_match",
  "min",
  "max",
  "before",
  "after",
  "path",
  "exists",
  "pattern",
  "flags",
  "match",
  "target",
  "criteria",
  "focus",
  "baseline_file",
];
const GRADER_TYPES = [
  "regex",
  "tool_used",
  "tool_order",
  "file_exists",
  "llm",
  "baseline",
];
const WORDS = ["wakaranai", "kimoi", "sangyo", "aa"];
const SKILLS = ["wakaranai", "kimoi", "aa"];
const EXPECTED = {
  "wakaranai-fires": { skill: "wakaranai", kind: "fires", word: "wakaranai" },
  "wakaranai-synonym-silent": { skill: "wakaranai", kind: "silent" },
  "kimoi-fires": { skill: "kimoi", kind: "fires", word: "kimoi" },
  "sangyo-fires": { skill: "kimoi", kind: "fires", word: "sangyo" },
  "kimoi-synonym-silent": { skill: "kimoi", kind: "silent" },
  "aa-fires": { skill: "aa", kind: "fires", word: "aa" },
  "aa-word-absent-silent": { skill: "aa", kind: "silent" },
};

const stat = (path) => {
  try {
    return statSync(path);
  } catch {
    return null;
  }
};

const unquote = (value) =>
  value.length >= 2 && "\"'".includes(value[0]) && value.at(-1) === value[0]
    ? value.slice(1, -1)
    : value;

const parseFrontmatter = (raw) => {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  if (lines[0].trimEnd() !== "---") {
    return { fields: {}, body: lines.join("\n") };
  }

  const close = lines.findIndex(
    (line, index) => index > 0 && line.trimEnd() === "---",
  );
  if (close < 0) {
    throw new Error("frontmatter の閉じ --- がありません");
  }

  const fields = {};
  let last = null;
  for (const line of lines.slice(1, close)) {
    if (line.trim() === "" || line.startsWith("#")) {
      continue;
    }

    if (/^\s/.test(line)) {
      if (last !== null) {
        fields[last] = `${fields[last]} ${line.trim()}`.trim();
      }

      continue;
    }

    const colon = line.indexOf(":");
    if (colon < 0) {
      throw new Error(`キーと値に読めない行です: ${line}`);
    }

    const key = line.slice(0, colon).trim();
    if (Object.hasOwn(fields, key)) {
      throw new Error(`キーが重複しています: ${key}`);
    }

    fields[key] = unquote(line.slice(colon + 1).trim());
    last = key;
  }

  return { fields, body: lines.slice(close + 1).join("\n") };
};

const bodyOf = (raw) => parseFrontmatter(raw).body;

const promptKeyErrors = (fields) =>
  Object.keys(fields)
    .filter((key) => !PROMPT_KEYS.includes(key))
    .map((key) => `prompt.md に許可されないキー: ${key}`);

const promptErrors = (raw) => {
  let parsed;
  try {
    parsed = parseFrontmatter(raw);
  } catch (error) {
    return [error.message];
  }

  return [
    ...promptKeyErrors(parsed.fields),
    ...(parsed.body.trim() === "" ? ["本文が空です"] : []),
  ];
};

const isCount = (value) => value !== undefined && /^\d+$/.test(value);

const allowedToolsErrors = (fields) =>
  fields.allowed_tools
    ?.replace(/[[\]\s]/g, "")
    .split(",")
    .includes("Skill")
    ? []
    : ["allowed_tools に Skill がありません"];

const maxTurnsErrors = (fields) =>
  isCount(fields.max_turns) && Number(fields.max_turns) >= 10
    ? []
    : ["max_turns は 10 以上の整数にしてください"];

const isSkillGrader = (fields) =>
  fields.type === "tool_used" && fields.tool === "Skill";

const skillNameOf = (inputMatch) =>
  /\)\?([\w-]+)"$/.exec(inputMatch ?? "")?.[1] ?? null;

const classifyGrader = (fields) => {
  const { min, max, arm } = fields;
  if (min === "0" && max === "0" && arm === "both") {
    return "silent";
  }

  const minOk = min === undefined || (isCount(min) && Number(min) >= 1);
  const maxOk =
    max === undefined ||
    (isCount(max) && Number(max) >= (min === undefined ? 1 : Number(min)));
  const armOk = arm === undefined || arm === "with-only";
  return minOk && maxOk && armOk ? "fires" : null;
};

const skillDirNames = (dir) =>
  readdirSync(dir).filter((name) => stat(join(dir, name))?.isDirectory());

const genericGraderErrors = (fields) => {
  const errors = [];
  for (const key of Object.keys(fields)) {
    if (!GRADER_KEYS.includes(key)) {
      errors.push(`採点役に許可されないキー: ${key}`);
    }
  }

  if (!GRADER_TYPES.includes(fields.type)) {
    errors.push(`type が 6 種のどれでもありません: ${fields.type}`);
  }

  if (fields.arm !== undefined && !["with-only", "both"].includes(fields.arm)) {
    errors.push(`arm が不正です: ${fields.arm}`);
  }

  if (
    fields.weight !== undefined &&
    !(
      Number.isFinite(Number(fields.weight)) &&
      fields.weight !== "" &&
      Number(fields.weight) > 0
    )
  ) {
    errors.push(`weight は正の数にしてください: ${fields.weight}`);
  }

  for (const key of ["min", "max"]) {
    if (fields[key] !== undefined && !isCount(fields[key])) {
      errors.push(`${key} は 0 以上の整数にしてください: ${fields[key]}`);
    }
  }

  if (
    isCount(fields.min) &&
    isCount(fields.max) &&
    Number(fields.min) > Number(fields.max)
  ) {
    errors.push("min が max より大きいです");
  }

  return errors;
};

const skillGraderErrors = (fields, skillsRoot) => {
  const errors = [];
  const inputMatch = fields.input_match ?? "";
  if (inputMatch === "") {
    errors.push("input_match がありません");
  } else {
    try {
      new RegExp(inputMatch);
    } catch (error) {
      errors.push(
        `input_match を正規表現として組み立てられません: ${error.message}`,
      );
    }

    const name = skillNameOf(inputMatch);
    if (name === null) {
      errors.push("input_match からスキル名を取り出せません");
    } else if (
      skillsRoot !== undefined &&
      !skillDirNames(skillsRoot).includes(name)
    ) {
      errors.push(`skills/ にスキル ${name} がありません`);
    }
  }

  if (classifyGrader(fields) === null) {
    errors.push("「発動する」にも「発動しない」にも分類できません");
  }

  return errors;
};

const graderErrors = (raw, options = {}) => {
  let fields;
  try {
    fields = parseFrontmatter(raw).fields;
  } catch (error) {
    return [error.message];
  }

  return [
    ...genericGraderErrors(fields),
    ...(isSkillGrader(fields)
      ? skillGraderErrors(fields, options.skillsDir)
      : []),
  ];
};

const coverageErrors = (entries, skills = SKILLS) => {
  const seen = Object.fromEntries(skills.map((skill) => [skill, new Set()]));
  for (const { fields } of entries) {
    const skill = skillNameOf(fields.input_match);
    const kind = classifyGrader(fields);
    if (skill in seen && kind !== null) {
      seen[skill].add(kind);
    }
  }

  return skills.flatMap((skill) =>
    ["fires", "silent"]
      .filter((kind) => !seen[skill].has(kind))
      .map((kind) => `${skill} に「${kind}」の採点役がありません`),
  );
};

const hasWord = (body, word) =>
  new RegExp(`(?<![A-Za-z0-9])${word}(?![A-Za-z0-9])`).test(body);

const firesErrors = (body, words = WORDS) =>
  words.some((word) => hasWord(body, word))
    ? []
    : [`本文に ${words.join(" / ")} が語として含まれません`];

const silentErrors = (body) =>
  WORDS.filter((word) => hasWord(body, word)).map(
    (word) => `本文に ${word} が含まれます`,
  );

const listCases = (dir) =>
  readdirSync(dir)
    .filter(
      (name) =>
        name !== "results" &&
        !name.startsWith(".") &&
        stat(join(dir, name))?.isDirectory(),
    )
    .sort();

const graderFiles = (caseDir) => {
  const dir = join(caseDir, "graders");
  return stat(dir)?.isDirectory()
    ? readdirSync(dir)
        .filter(
          (name) => name.endsWith(".md") && stat(join(dir, name))?.isFile(),
        )
        .sort()
    : [];
};

const checkCaseDir = (caseDir) => {
  const errors = [];
  const promptPath = join(caseDir, "prompt.md");
  if (stat(promptPath)?.isFile()) {
    errors.push(...promptErrors(readFileSync(promptPath, "utf8")));
  } else {
    errors.push("prompt.md がありません");
  }

  if (graderFiles(caseDir).length === 0) {
    errors.push("graders/*.md がありません");
  }

  return errors;
};

const graderCountErrors = (caseDir) =>
  graderFiles(caseDir).length === 1
    ? []
    : ["採点役はちょうど 1 つにしてください"];

const checkCaseNames = (names) => {
  const errors = [];
  const expected = Object.keys(EXPECTED);
  for (const name of new Set(names)) {
    if (names.filter((other) => other === name).length > 1) {
      errors.push(`ケース名が重複しています: ${name}`);
    }

    if (!expected.includes(name)) {
      errors.push(`余分なケース: ${name}`);
    }
  }

  for (const name of expected) {
    if (!names.includes(name)) {
      errors.push(`足りないケース: ${name}`);
    }
  }

  return errors;
};

const readmeErrors = (dir) => {
  const path = join(dir, "README.md");
  if (!readdirSync(dir).includes("README.md") || !stat(path)?.isFile()) {
    return ["README.md がファイルとしてありません"];
  }

  return readFileSync(path, "utf8").trim() === "" ? ["README.md が空です"] : [];
};

const envWithoutGit = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  );

const gitIgnored = (cwd, path) => {
  const result = gitSpawn(["check-ignore", "-q", "--", path], {
    cwd,
    env: { ...envWithoutGit(), GIT_CEILING_DIRECTORIES: dirname(cwd) },
    encoding: "utf8",
  });
  if (result.error) {
    throw result.error;
  }

  if (result.status === 0) {
    return true;
  }

  if (result.status === 1) {
    return false;
  }

  throw new Error(`git check-ignore が失敗しました: ${result.stderr}`);
};

const tmp = () => mkdtempSync(join(tmpdir(), "evals-test-"));

const build = (root, files) => {
  for (const [relative, content] of Object.entries(files)) {
    const path = join(root, relative);
    if (relative.endsWith("/")) {
      mkdirSync(path, { recursive: true });
    } else {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
  }

  return root;
};

const gitRepo = (gitignore) => {
  const root = tmp();
  const init = gitSpawn(["init", "-q"], {
    cwd: root,
    env: envWithoutGit(),
    encoding: "utf8",
  });
  assert.equal(init.status, 0, init.stderr);
  writeFileSync(join(root, ".gitignore"), gitignore);
  return root;
};

const fm = (lines, body = "") => `---\n${lines.join("\n")}\n---\n${body}`;
const inputMatch = (skill) => String.raw`"skill"\s*:\s*"(?:[\w-]+:)?${skill}"`;
const grader = (extra = [], skill = "kimoi") =>
  fm([
    "type: tool_used",
    "tool: Skill",
    `input_match: '${inputMatch(skill)}'`,
    ...extra,
  ]);
const SILENT = ["min: 0", "max: 0", "arm: both"];
const PROMPT_OK = fm(
  ["max_turns: 10", "allowed_tools: [Skill]"],
  "\nテスト発話\n",
);
const fieldsOf = (raw) => parseFrontmatter(raw).fields;
const entry = (skill, extra = []) => ({
  fields: fieldsOf(grader(extra, skill)),
});

const realCases = () => {
  const names = listCases(evalsDir);
  assert.notEqual(names.length, 0, "wakaranai/evals/ にケースがありません");
  return names.map((name) => {
    const dir = join(evalsDir, name);
    return {
      name,
      dir,
      promptRaw: readFileSync(join(dir, "prompt.md"), "utf8"),
      graders: graderFiles(dir).map((file) => ({
        file,
        fields: fieldsOf(readFileSync(join(dir, "graders", file), "utf8")),
      })),
    };
  });
};

const realSkillGraders = () =>
  realCases().flatMap((c) =>
    c.graders
      .filter((g) => isSkillGrader(g.fields))
      .map((g) => ({ ...g, caseName: c.name })),
  );

const inputsFor = (skill) => [
  `{"skill":"wakaranai:${skill}"}`,
  `{"skill":"${skill}"}`,
  `{"skill" : "wakaranai:${skill}"}`,
  `{"skill":"wakaranai:${skill}","args":"x"}`,
];

test("C001 実物の全ケースに、空でない本文の prompt.md と 1 件以上の採点役がある", () => {
  const names = listCases(evalsDir);
  assert.notEqual(names.length, 0);
  for (const name of names) {
    assert.deepEqual(checkCaseDir(join(evalsDir, name)), [], name);
  }
});

test("C002 正しい 1 ケースは項目 1 と prompt の検査を通る", () => {
  const root = build(tmp(), {
    "foo/prompt.md": PROMPT_OK,
    "foo/graders/skill-fired.md": grader(),
  });
  assert.deepEqual(checkCaseDir(join(root, "foo")), []);
  assert.deepEqual(promptErrors(PROMPT_OK), []);
});

test("C003 本文が空になる 3 形は落ちる", () => {
  const forms = {
    "frontmatter だけ": fm(["max_turns: 10"]),
    空白と改行だけ: fm(["max_turns: 10"], "  \n\n \n"),
    "0 バイト": "",
  };
  for (const [label, text] of Object.entries(forms)) {
    const root = build(tmp(), {
      "foo/prompt.md": text,
      "foo/graders/skill-fired.md": grader(),
    });
    assert.ok(checkCaseDir(join(root, "foo")).length > 0, label);
  }
});

test("C006 prompt.md が無いケースは落ちる", () => {
  const root = build(tmp(), { "foo/graders/skill-fired.md": grader() });
  assert.ok(checkCaseDir(join(root, "foo")).length > 0);
});

test("C007 採点役が無い 3 形は落ちる", () => {
  const forms = {
    "graders/ が無い": { "foo/prompt.md": PROMPT_OK },
    "graders/ が空": { "foo/prompt.md": PROMPT_OK, "foo/graders/": "" },
    "notes.txt だけ": {
      "foo/prompt.md": PROMPT_OK,
      "foo/graders/notes.txt": "x",
    },
  };
  for (const [label, files] of Object.entries(forms)) {
    const root = build(tmp(), files);
    assert.ok(checkCaseDir(join(root, "foo")).length > 0, label);
  }
});

test("C011 採点役が 2 件なら、項目 1 は通り、ちょうど 1 件の検査は落ちる", () => {
  const root = build(tmp(), {
    "foo/prompt.md": PROMPT_OK,
    "foo/graders/skill-fired.md": grader(),
    "foo/graders/skill-extra.md": grader(),
  });
  assert.deepEqual(checkCaseDir(join(root, "foo")), []);
  assert.ok(graderCountErrors(join(root, "foo")).length > 0);
});

test("C012 実物の全ケースの prompt.md のキーが許可キーだけ", () => {
  for (const c of realCases()) {
    assert.deepEqual(promptKeyErrors(fieldsOf(c.promptRaw)), [], c.name);
  }
});

test("C013 許可 13 キーを全部書いた prompt.md は通る", () => {
  const keys = PROMPT_KEYS;
  assert.deepEqual(
    promptErrors(
      fm(
        keys.map((key) => `${key}: x`),
        "本文",
      ),
    ),
    [],
  );
});

test("C015 未知のキーを書いた prompt.md は落ちる", () => {
  assert.ok(promptErrors(fm(["max_turns: 10", "foo: bar"], "本文")).length > 0);
  assert.ok(promptErrors(fm(["type: regex"], "本文")).length > 0);
});

test("C016 許可キーの綴り違いは落ちる", () => {
  for (const line of [
    "allowed_tool: [Skill]",
    "max-turns: 10",
    "Max_Turns: 10",
  ]) {
    assert.ok(promptErrors(fm([line], "本文")).length > 0, line);
  }
});

test("C021 frontmatter が無い prompt.md はキー 0 個で通る", () => {
  assert.deepEqual(fieldsOf("本文だけ"), {});
  assert.deepEqual(promptErrors("本文だけ"), []);
});

test("C022 閉じの --- が無い frontmatter はエラーで落ちる", () => {
  const text = "---\nmax_turns: 10\n本文\n";
  assert.throws(() => parseFrontmatter(text));
  assert.ok(promptErrors(text).length > 0);
});

test("C023 空の frontmatter の prompt.md は通る", () => {
  assert.deepEqual(fieldsOf("---\n---\n本文\n"), {});
  assert.deepEqual(promptErrors("---\n---\n本文\n"), []);
});

test("C024 インデントされた入れ子行はキーに数えない", () => {
  const text = fm(["env:", "  FOO: bar", "  BAZ: 1", "max_turns: 10"], "本文");
  assert.deepEqual(Object.keys(fieldsOf(text)), ["env", "max_turns"]);
  assert.deepEqual(promptErrors(text), []);
});

test("C025 # で始まる行と空行は無視する", () => {
  const text = fm(
    ["# コメント", "", "max_turns: 10", "", "# もう 1 つ"],
    "本文",
  );
  assert.deepEqual(Object.keys(fieldsOf(text)), ["max_turns"]);
  assert.deepEqual(promptErrors(text), []);
});

test("C026 同じキーが 2 回出たら落ちる", () => {
  const text = fm(["max_turns: 10", "max_turns: 20"], "本文");
  assert.throws(() => parseFrontmatter(text));
  assert.ok(promptErrors(text).length > 0);
});

test("C027 CRLF は LF と同じに読む", () => {
  const lf = fm(["max_turns: 10", "allowed_tools: [Skill]"], "本文\n");
  const crlf = lf.replace(/\n/g, "\r\n");
  assert.deepEqual(parseFrontmatter(crlf), parseFrontmatter(lf));
  assert.deepEqual(promptErrors(crlf), []);
});

test("C028 本文の中の --- 区間はキー検査の対象にしない", () => {
  const text = fm(["max_turns: 10"], "\n本文\n---\nfoo: bar\n---\n");
  assert.deepEqual(Object.keys(fieldsOf(text)), ["max_turns"]);
  assert.deepEqual(promptErrors(text), []);
});

test("C060 値のクォートを外し、値の中のコロンで切らない", () => {
  const text = fm([
    'description: "引用つきの値"',
    `input_match: '${inputMatch("kimoi")}'`,
  ]);
  assert.equal(fieldsOf(text).description, "引用つきの値");
  assert.equal(
    fieldsOf(text).input_match,
    String.raw`"skill"\s*:\s*"(?:[\w-]+:)?kimoi"`,
  );
});

test("C033 実物の全採点役の type が 6 種のどれか", () => {
  for (const c of realCases()) {
    for (const g of c.graders) {
      assert.ok(GRADER_TYPES.includes(g.fields.type), `${c.name}/${g.file}`);
    }
  }
});

test("C034 type が 6 種それぞれの採点役は通る", () => {
  for (const type of GRADER_TYPES) {
    assert.deepEqual(graderErrors(fm([`type: ${type}`])), [], type);
  }
});

test("C040 type の綴り違いは落ちる", () => {
  for (const type of ["regexp", "tool-used", "LLM"]) {
    assert.ok(graderErrors(fm([`type: ${type}`])).length > 0, type);
  }
});

test("C043 type が得られない 3 形は落ちる", () => {
  assert.ok(graderErrors(fm(["type:"])).length > 0);
  assert.ok(graderErrors(fm(["weight: 1"])).length > 0);
  assert.ok(graderErrors("本文だけのファイル").length > 0);
});

test("C047 arm が with-only か both なら通る", () => {
  for (const arm of ["with-only", "both"]) {
    assert.deepEqual(graderErrors(fm(["type: regex", `arm: ${arm}`])), [], arm);
  }
});

test("C049 arm が許可外の値なら落ちる", () => {
  assert.ok(graderErrors(fm(["type: regex", "arm: without-only"])).length > 0);
});

test("C050 weight は正の数だけ通る", () => {
  for (const weight of ["abc", "0", "-1"]) {
    assert.ok(
      graderErrors(fm(["type: regex", `weight: ${weight}`])).length > 0,
      weight,
    );
  }

  for (const weight of ["2", "0.5"]) {
    assert.deepEqual(
      graderErrors(fm(["type: regex", `weight: ${weight}`])),
      [],
      weight,
    );
  }
});

test("C051 採点役の未知キーは落ち、許可キーは通る", () => {
  assert.ok(graderErrors(fm(["type: regex", "foo: bar"])).length > 0);
  const all = [
    "type: regex",
    "weight: 1",
    "arm: both",
    "tool: Skill",
    "input_match: x",
    "min: 1",
    "max: 2",
    "before: a",
    "after: b",
    "path: p",
    "exists: true",
    "pattern: q",
    "flags: i",
    "match: m",
    "target: t",
    "criteria: c",
    "focus: f",
    "baseline_file: bf",
  ];
  assert.deepEqual(graderErrors(fm(all)), []);
});

test("C052 実物の Skill 採点役の input_match が正規表現として組み立てられる", () => {
  const graders = realSkillGraders();
  assert.notEqual(graders.length, 0);
  for (const g of graders) {
    assert.doesNotThrow(
      () => new RegExp(g.fields.input_match),
      `${g.caseName}/${g.file}`,
    );
  }
});

test("C053 実物の採点役は自分のスキルの入力 4 形に当たる", () => {
  for (const g of realSkillGraders()) {
    const re = new RegExp(g.fields.input_match);
    for (const input of inputsFor(EXPECTED[g.caseName].skill)) {
      assert.ok(re.test(input), `${g.caseName}: ${input}`);
    }
  }
});

test("C054 実物の採点役は他のスキルの入力に当たらない", () => {
  for (const g of realSkillGraders()) {
    const re = new RegExp(g.fields.input_match);
    for (const other of SKILLS.filter(
      (skill) => skill !== EXPECTED[g.caseName].skill,
    )) {
      for (const input of inputsFor(other)) {
        assert.equal(re.test(input), false, `${g.caseName}: ${input}`);
      }
    }
  }
});

test("C061 kimoi の採点役の input_match は kimoi だけに当たる", () => {
  const re = new RegExp(fieldsOf(grader()).input_match);
  assert.ok(re.test('{"skill":"wakaranai:kimoi"}'));
  for (const input of [
    '{"skill":"wakaranai:wakaranai"}',
    '{"skill":"wakaranai:aa"}',
    '{"skill":"xkimoi"}',
    '{"skill":"kimoi2"}',
  ]) {
    assert.equal(re.test(input), false, input);
  }
});

test("C065 壊れた正規表現の input_match は、組み立てられないエラーで落ちる", () => {
  for (const prefix of ["(", "*", "["]) {
    const errors = graderErrors(
      fm([
        "type: tool_used",
        "tool: Skill",
        `input_match: ${prefix}${inputMatch("kimoi")}`,
      ]),
    );
    assert.ok(
      errors.some((message) =>
        message.includes("正規表現として組み立てられません"),
      ),
      prefix,
    );
  }
});

test("C068 Skill 採点役に input_match が無い、または空なら落ちる", () => {
  assert.ok(graderErrors(fm(["type: tool_used", "tool: Skill"])).length > 0);
  assert.ok(
    graderErrors(fm(["type: tool_used", "tool: Skill", "input_match:"]))
      .length > 0,
  );
});

test("C070 tool_used かつ Skill でない採点役は input_match を検査しない", () => {
  assert.deepEqual(
    graderErrors(fm(["type: tool_used", "tool: Bash", "input_match: ("])),
    [],
  );
  assert.deepEqual(graderErrors(fm(["type: regex", "tool: Skill"])), []);
});

test("C072 実物の Skill 採点役が指すスキル名が skills/ に実在する", () => {
  const graders = realSkillGraders();
  assert.notEqual(graders.length, 0);
  const names = skillDirNames(skillsDir);
  for (const g of graders) {
    assert.ok(
      names.includes(skillNameOf(g.fields.input_match)),
      `${g.caseName}/${g.file}`,
    );
  }
});

test("C073 skills/ に kimoi があれば kimoi を指す採点役は通る", () => {
  const root = build(tmp(), { "skills/kimoi/SKILL.md": "x" });
  assert.deepEqual(
    graderErrors(grader(), { skillsDir: join(root, "skills") }),
    [],
  );
});

test("C074 skills/ に無いスキル名を指す採点役は落ちる", () => {
  const withoutKimoi = build(tmp(), { "skills/aa/SKILL.md": "x" });
  assert.ok(
    graderErrors(grader(), { skillsDir: join(withoutKimoi, "skills") }).length >
      0,
  );
  const withKimoi = build(tmp(), { "skills/kimoi/SKILL.md": "x" });
  assert.ok(
    graderErrors(grader([], "nonexistent"), {
      skillsDir: join(withKimoi, "skills"),
    }).length > 0,
  );
});

test("C076 kimoi-old だけがあるとき kimoi を指す採点役は落ちる", () => {
  const root = build(tmp(), { "skills/kimoi-old/SKILL.md": "x" });
  assert.ok(
    graderErrors(grader(), { skillsDir: join(root, "skills") }).length > 0,
  );
});

test("C077 skills/kimoi が通常ファイルなら落ちる", () => {
  const root = build(tmp(), { "skills/kimoi": "x" });
  assert.ok(
    graderErrors(grader(), { skillsDir: join(root, "skills") }).length > 0,
  );
});

test('C078 末尾が )?名前" の形でない input_match はスキル名を取り出せず落ちる', () => {
  const text = fm([
    "type: tool_used",
    "tool: Skill",
    String.raw`input_match: '"skill"\s*:\s*"wakaranai:kimoi"'`,
  ]);
  const root = build(tmp(), { "skills/kimoi/SKILL.md": "x" });
  assert.ok(graderErrors(text, { skillsDir: join(root, "skills") }).length > 0);
  assert.equal(skillNameOf(fieldsOf(text).input_match), null);
});

test("C079 大文字 Kimoi を指す採点役は、skills/kimoi があっても落ちる", () => {
  const root = build(tmp(), { "skills/kimoi/SKILL.md": "x" });
  assert.ok(
    graderErrors(grader([], "Kimoi"), { skillsDir: join(root, "skills") })
      .length > 0,
  );
});

test("C080 実物で 3 スキルそれぞれに「発動する」と「発動しない」がある", () => {
  assert.deepEqual(coverageErrors(realSkillGraders()), []);
});

test("C081 実物の kimoi の「発動する」は kimoi-fires と sangyo-fires", () => {
  const names = realSkillGraders()
    .filter(
      (g) =>
        skillNameOf(g.fields.input_match) === "kimoi" &&
        classifyGrader(g.fields) === "fires",
    )
    .map((g) => g.caseName)
    .sort();
  assert.deepEqual(names, ["kimoi-fires", "sangyo-fires"]);
});

test("C082 実物の全 Skill 採点役が分類でき、「発動しない」は min:0 max:0 arm:both を持つ", () => {
  const graders = realSkillGraders();
  assert.notEqual(graders.length, 0);
  for (const g of graders) {
    const kind = classifyGrader(g.fields);
    assert.notEqual(kind, null, `${g.caseName}/${g.file}`);
    if (kind === "silent") {
      assert.deepEqual(
        [g.fields.min, g.fields.max, g.fields.arm],
        ["0", "0", "both"],
        g.caseName,
      );
    }
  }
});

test("C084 3 スキルそれぞれに fires と silent が 1 つずつあれば通る", () => {
  const entries = SKILLS.flatMap((skill) => [
    entry(skill),
    entry(skill, SILENT),
  ]);
  assert.deepEqual(coverageErrors(entries), []);
});

test("C085 「発動する」の 5 形は通る", () => {
  const forms = [
    ["min: 1"],
    ["min: 3"],
    [],
    ["arm: with-only", "min: 1"],
    ["min: 1", "max: 3"],
  ];
  for (const extra of forms) {
    assert.equal(
      classifyGrader(fieldsOf(grader(extra))),
      "fires",
      extra.join(" "),
    );
    assert.deepEqual(graderErrors(grader(extra)), [], extra.join(" "));
  }
});

test("C088 aa に silent だけ、または fires だけなら落ちる", () => {
  const others = ["wakaranai", "kimoi"].flatMap((skill) => [
    entry(skill),
    entry(skill, SILENT),
  ]);
  assert.ok(coverageErrors([...others, entry("aa", SILENT)]).length > 0);
  assert.ok(coverageErrors([...others, entry("aa")]).length > 0);
});

test("C090 分類できない 6 形は落ちる", () => {
  const forms = [
    ["min: 0", "max: 0"],
    ["min: 0", "max: 0", "arm: with-only"],
    ["max: 0", "arm: both"],
    ["min: 0", "arm: both"],
    ["min: 0", "max: 1", "arm: both"],
    ["arm: both"],
  ];
  for (const extra of forms) {
    assert.equal(
      classifyGrader(fieldsOf(grader(extra))),
      null,
      extra.join(" "),
    );
    assert.ok(graderErrors(grader(extra)).length > 0, extra.join(" "));
  }
});

test("C095 min と max が不正な 4 形は落ちる", () => {
  const forms = [
    ["min: 1", "max: 0", "arm: both"],
    ["min: -1"],
    ["min: abc"],
    ["min: 1.5"],
  ];
  for (const extra of forms) {
    assert.ok(graderErrors(grader(extra)).length > 0, extra.join(" "));
  }
});

test("C100 スキルはケース名でなく input_match で決める", () => {
  const entries = [
    { name: "kimoi-fires", ...entry("wakaranai") },
    entry("wakaranai", SILENT),
    entry("kimoi", SILENT),
    entry("aa"),
    entry("aa", SILENT),
  ];
  const errors = coverageErrors(entries);
  assert.equal(errors.length, 1);
  assert.ok(errors[0].includes("kimoi"));
});

test("C101 実物の fires ケースの本文が対応する語を語の境界つきで含む", () => {
  for (const c of realCases().filter(
    (item) => EXPECTED[item.name]?.kind === "fires",
  )) {
    assert.deepEqual(
      firesErrors(bodyOf(c.promptRaw), [EXPECTED[c.name].word]),
      [],
      c.name,
    );
  }
});

test("C105 実物の silent ケースの本文が 4 語のどれも含まない", () => {
  const cases = realCases().filter(
    (item) => EXPECTED[item.name]?.kind === "silent",
  );
  assert.equal(cases.length, 3);
  for (const c of cases) {
    assert.deepEqual(silentErrors(bodyOf(c.promptRaw)), [], c.name);
  }
});

test("C107 日本語・記号・ハイフン・下線は語の境界になる", () => {
  for (const body of [
    "> 引用\n\nwakaranai",
    "wakaranaiと書く",
    "これはwakaranai",
    "(wakaranai)",
    "wakaranai-fires",
    "wakaranai_x",
  ]) {
    assert.deepEqual(firesErrors(body, ["wakaranai"]), [], body);
  }
});

test("C109 直前か直後が ASCII 英数字なら語として含まない", () => {
  for (const body of ["awakaranai", "wakaranai2", "wakaranaix"]) {
    assert.ok(firesErrors(body, ["wakaranai"]).length > 0, body);
  }
});

test("C115 語が無い本文の fires は落ちる", () => {
  assert.ok(firesErrors("分からない", ["wakaranai"]).length > 0);
});

test("C116 aa が単独の語として出る本文は通る", () => {
  for (const body of ["aa で説明して", "a aa b", "このaaを説明"]) {
    assert.deepEqual(firesErrors(body, ["aa"]), [], body);
  }
});

test("C117 aa が別の語の途中にしか無い本文は落ちる", () => {
  for (const body of ["aaa", "baa", "a"]) {
    assert.ok(firesErrors(body, ["aa"]).length > 0, body);
  }
});

test("C122 4 つの語それぞれを含む fires は通る", () => {
  for (const word of ["wakaranai", "kimoi", "sangyo", "aa"]) {
    assert.deepEqual(firesErrors(`これは ${word} です`, [word]), [], word);
  }
});

test("C124 含むべき語の指定は厳密で、一般則は 4 語のどれかでよい", () => {
  assert.ok(firesErrors("kimoi", ["sangyo"]).length > 0);
  assert.ok(firesErrors("sangyo", ["kimoi"]).length > 0);
  assert.deepEqual(firesErrors("sangyo", WORDS), []);
});

test("C126 fires の本文が他のスキルの語を含んでもよい", () => {
  assert.deepEqual(firesErrors("wakaranai と kimoi", ["wakaranai"]), []);
});

test("C127 語が frontmatter にだけある fires は落ちる", () => {
  const text = fm(["description: wakaranai の説明"], "\n分からない\n");
  assert.ok(firesErrors(bodyOf(text), ["wakaranai"]).length > 0);
});

test("C128 語の照合は大文字小文字を区別する", () => {
  assert.ok(firesErrors("Kimoi", ["kimoi"]).length > 0);
  assert.ok(firesErrors("WAKARANAI", ["wakaranai"]).length > 0);
  assert.deepEqual(silentErrors("Kimoi WAKARANAI"), []);
});

test("C130 同義語だけの silent は通る", () => {
  for (const body of ["分からない", "キモい", "アスキーアートで説明して"]) {
    assert.deepEqual(silentErrors(body), [], body);
  }
});

test("C133 4 語のどれかが語として出る silent は落ちる", () => {
  for (const body of ["wakaranai", "kimoi", "sangyo", "aa", "このaaを"]) {
    assert.ok(silentErrors(body).length > 0, body);
  }
});

test("C138 語の境界を満たさない出方だけの silent は通る", () => {
  for (const body of ["aaa", "awakaranai", "kimoi2", "xsangyo"]) {
    assert.deepEqual(silentErrors(body), [], body);
  }
});

test("C142 語が frontmatter にだけある silent は通る", () => {
  const text = fm(["description: aa の説明"], "\nアスキーアートで説明して\n");
  assert.deepEqual(silentErrors(bodyOf(text)), []);
});

test("C143 実物のケース名が 7 つに過不足なく一致し重複しない", () => {
  const names = listCases(evalsDir);
  assert.deepEqual(checkCaseNames(names), []);
  assert.equal(new Set(names).size, 7);
});

test("C145 正しい 7 名は通る", () => {
  assert.deepEqual(checkCaseNames(Object.keys(EXPECTED)), []);
});

test("C146 7 名を壊した 4 形は落ちる", () => {
  const names = Object.keys(EXPECTED);
  const forms = [
    names.filter((name) => name !== "sangyo-fires"),
    [...names, "extra-case"],
    names.map((name) => (name === "kimoi-fires" ? "Kimoi-fires" : name)),
    names.map((name) => (name === "aa-fires" ? "aa-fire" : name)),
  ];
  for (const form of forms) {
    assert.ok(checkCaseNames(form).length > 0, form.join(","));
  }
});

test("C150 名前が重複した配列は落ちる", () => {
  const names = Object.keys(EXPECTED);
  assert.ok(
    checkCaseNames(
      names.map((name) => (name === "aa-fires" ? "kimoi-fires" : name)),
    ).length > 0,
  );
  assert.ok(checkCaseNames([...names, "kimoi-fires"]).length > 0);
});

test("C152 README.md と results/ と . で始まるディレクトリはケースに数えない", () => {
  const root = build(tmp(), {
    "README.md": "x",
    "results/x/aggregate-result.json": "{}",
    ".hidden/x": "x",
    "foo/prompt.md": "x",
  });
  assert.deepEqual(listCases(root), ["foo"]);
});

test("C155 実物のリポジトリで results の集計ファイルが無視される", () => {
  assert.equal(
    gitIgnored(repoRoot, "wakaranai/evals/results/x/aggregate-result.json"),
    true,
  );
});

test("C156 results を無視する規則があれば集計ファイルが無視される", () => {
  for (const rule of ["wakaranai/evals/results/\n", "results/\n"]) {
    assert.equal(
      gitIgnored(
        gitRepo(rule),
        "wakaranai/evals/results/x/aggregate-result.json",
      ),
      true,
      rule,
    );
  }
});

test("C157 規則が無い、または別のパスの規則なら無視されない", () => {
  for (const rule of ["", "other/results/\n"]) {
    assert.equal(
      gitIgnored(
        gitRepo(rule),
        "wakaranai/evals/results/x/aggregate-result.json",
      ),
      false,
      rule,
    );
  }
});

test("C160 実物の全ケースの prompt.md と採点役が無視されていない", () => {
  for (const c of realCases()) {
    assert.equal(
      gitIgnored(repoRoot, `wakaranai/evals/${c.name}/prompt.md`),
      false,
      c.name,
    );
    for (const g of c.graders) {
      assert.equal(
        gitIgnored(repoRoot, `wakaranai/evals/${c.name}/graders/${g.file}`),
        false,
        `${c.name}/${g.file}`,
      );
    }
  }
});

test("C162 git リポジトリでない場所では失敗にする", () => {
  assert.throws(() => gitIgnored(tmp(), "x"));
});

test("C163 実物の wakaranai/evals/README.md が空でないファイルとしてある", () => {
  assert.deepEqual(readmeErrors(evalsDir), []);
});

test("C164 README.md が中身つきであれば通る", () => {
  assert.deepEqual(readmeErrors(build(tmp(), { "README.md": "説明" })), []);
});

test("C165 README.md がファイルとして無い 3 形は落ちる", () => {
  const forms = {
    無い: { "other.md": "x" },
    ディレクトリ: { "README.md/x": "x" },
    小文字: { "readme.md": "説明" },
  };
  for (const [label, files] of Object.entries(forms)) {
    assert.ok(readmeErrors(build(tmp(), files)).length > 0, label);
  }
});

test("C167 README.md が空か空白だけなら落ちる", () => {
  for (const text of ["", "  \n"]) {
    assert.ok(
      readmeErrors(build(tmp(), { "README.md": text })).length > 0,
      JSON.stringify(text),
    );
  }
});

test("C169 実物の採点役のファイル名が、発動する側は skill-fired.md、しない側は skill-silent.md", () => {
  for (const c of realCases()) {
    for (const g of c.graders) {
      assert.equal(
        g.file,
        classifyGrader(g.fields) === "fires"
          ? "skill-fired.md"
          : "skill-silent.md",
        c.name,
      );
    }
  }
});

test("C170 実物の各ケースの採点役がちょうど 1 つ", () => {
  for (const c of realCases()) {
    assert.deepEqual(graderCountErrors(c.dir), [], c.name);
  }
});

test("C171 実物の全 prompt.md の allowed_tools に Skill がある", () => {
  for (const c of realCases()) {
    assert.deepEqual(allowedToolsErrors(fieldsOf(c.promptRaw)), [], c.name);
  }
});

test("C172 実物の全 prompt.md の max_turns が 10 以上の整数", () => {
  for (const c of realCases()) {
    assert.deepEqual(maxTurnsErrors(fieldsOf(c.promptRaw)), [], c.name);
  }
});

test("C173 実物の 7 ケースが仕様の表のスキルと発動する・しないに対応する", () => {
  const cases = realCases();
  assert.deepEqual(
    cases.map((c) => c.name).sort(),
    Object.keys(EXPECTED).sort(),
  );
  for (const c of cases) {
    assert.equal(c.graders.length, 1, c.name);
    assert.equal(
      skillNameOf(c.graders[0].fields.input_match),
      EXPECTED[c.name].skill,
      c.name,
    );
    assert.equal(
      classifyGrader(c.graders[0].fields),
      EXPECTED[c.name].kind,
      c.name,
    );
  }
});

test("C174 allowed_tools に Skill があれば通り、無ければ落ちる", () => {
  for (const line of [
    "allowed_tools: [Skill]",
    "allowed_tools: [Read, Skill, Bash]",
  ]) {
    assert.deepEqual(
      allowedToolsErrors(fieldsOf(fm([line], "本文"))),
      [],
      line,
    );
  }

  assert.ok(
    allowedToolsErrors(fieldsOf(fm(["allowed_tools: [Read, Bash]"], "本文")))
      .length > 0,
  );
  assert.ok(
    allowedToolsErrors(fieldsOf(fm(["max_turns: 10"], "本文"))).length > 0,
  );
});

test("C175 max_turns が 10 以上の整数なら通り、それ以外は落ちる", () => {
  for (const value of ["10", "25"]) {
    assert.deepEqual(
      maxTurnsErrors(fieldsOf(fm([`max_turns: ${value}`], "本文"))),
      [],
      value,
    );
  }

  for (const value of ["9", "abc", "10.5"]) {
    assert.ok(
      maxTurnsErrors(fieldsOf(fm([`max_turns: ${value}`], "本文"))).length > 0,
      value,
    );
  }

  assert.ok(
    maxTurnsErrors(fieldsOf(fm(["allowed_tools: [Skill]"], "本文"))).length > 0,
  );
});

test("C177 作業ディレクトリが違っても実物の 7 ケースを読める", () => {
  const before = process.cwd();
  process.chdir(tmp());
  try {
    assert.equal(realCases().length, 7);
  } finally {
    process.chdir(before);
  }
});
