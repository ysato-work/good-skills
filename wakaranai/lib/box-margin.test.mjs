import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as box from "./box.mjs";

const hasNumber = (line, number) =>
  new RegExp(`(?<![\\d-])${number}(?!\\d)`).test(line);
const hasNegative = (line, number) =>
  new RegExp(`(?<!\\d)-${number}(?!\\d)`).test(line);
const oneLine = (text) => {
  const body = text.replace(/\n$/, "");
  assert.equal(body.includes("\n"), false, "1 行であること");
  return body;
};

function fakeProc(processes) {
  const root = mkdtempSync(join(tmpdir(), "box-proc-"));
  for (const [pid, spec] of Object.entries(processes)) {
    mkdirSync(join(root, pid), { recursive: true });
    if (spec.stat !== null) {
      writeFileSync(
        join(root, pid, "stat"),
        spec.stat ?? `${pid} (proc) S ${spec.ppid} ${pid} ${pid} 0 -1 0`,
      );
    }

    if (spec.noFd) continue;
    mkdirSync(join(root, pid, "fd"));
    const fds = spec.fds ?? {};
    for (const number of ["0", "1", "2"]) {
      symlinkSync(fds[number] ?? "/dev/null", join(root, pid, "fd", number));
    }
  }

  return root;
}

function fakeStty(result) {
  const calls = [];
  const stty = (...args) => {
    calls.push(args);
    if (typeof result === "function") return result(...args);
    return result;
  };

  return { stty, calls };
}

const chainWithTerminal = () =>
  fakeProc({
    300: { ppid: 200 },
    200: { ppid: 100 },
    100: { ppid: 1, fds: { 0: "/dev/pts/4" } },
  });

test("T138-01: marginLine と terminalColumns が export されている", () => {
  assert.equal(typeof box.marginLine, "function");
  assert.equal(typeof box.terminalColumns, "function");
});

test("T138-02: 余白が十分あるとき、引き算そのままの 80 を返し、収まると言う", () => {
  const line = oneLine(box.marginLine(100, 20));
  assert.equal(line.startsWith("余白:"), true);
  assert.equal(hasNumber(line, 80), true);
  assert.equal(line.includes("収まる"), true);
  assert.equal(line.includes("収まらない"), false);
  assert.equal(hasNumber(line, 76), false, "4 を引いた数を返さない");
});

test("T138-03: 余白がちょうど 4 なら収まる（境界）", () => {
  const line = oneLine(box.marginLine(24, 20));
  assert.equal(line.startsWith("余白:"), true);
  assert.equal(hasNumber(line, 4), true);
  assert.equal(line.includes("収まる"), true);
  assert.equal(line.includes("収まらない"), false);
});

test("T138-04: 余白が 3 なら収まらない（境界）", () => {
  const line = oneLine(box.marginLine(23, 20));
  assert.equal(line.startsWith("余白:"), true);
  assert.equal(hasNumber(line, 3), true);
  assert.equal(line.includes("収まらない"), true);
});

test("T138-05: 余白が 0 なら収まらない", () => {
  const line = oneLine(box.marginLine(20, 20));
  assert.equal(line.startsWith("余白:"), true);
  assert.equal(hasNumber(line, 0), true);
  assert.equal(line.includes("収まらない"), true);
});

test("T138-06: 余白が負（図が端末より広い）なら、マイナス付きの数で収まらないと言う", () => {
  const line = oneLine(box.marginLine(10, 20));
  assert.equal(line.startsWith("余白:"), true);
  assert.equal(hasNegative(line, 10), true);
  assert.equal(line.includes("収まらない"), true);
  assert.equal(line.includes("収まる"), false);
});

test("T138-07: 列数が取れなかったときは、取れなかったと言う", () => {
  const line = oneLine(box.marginLine(undefined, 20));
  assert.equal(line, "余白: 分かりません（端末の横幅が取れませんでした）");
  assert.equal(line.includes("収まる"), false);
  assert.equal(line.includes("収まらない"), false);
});

test("T138-08: 親の 2 つ上に端末があれば、その端末で stty を呼び、列数を数で返す", () => {
  const { stty, calls } = fakeStty("58 135");
  const columns = box.terminalColumns({
    procRoot: chainWithTerminal(),
    stty,
    pid: 300,
  });
  assert.equal(columns, 135);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "/dev/pts/4");
});

test("T138-09: 自分自身が端末を持っていれば、その端末で stty を呼ぶ", () => {
  const procRoot = fakeProc({ 300: { ppid: 200, fds: { 0: "/dev/pts/3" } } });
  const { stty, calls } = fakeStty("24 80");
  assert.equal(box.terminalColumns({ procRoot, stty, pid: 300 }), 80);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "/dev/pts/3");
});

test("T138-10: fd 0 と 1 が端末でなく fd 2 だけが /dev/tty のとき、それを使う", () => {
  const procRoot = fakeProc({
    300: { ppid: 1, fds: { 0: "/dev/null", 1: "pipe:[123]", 2: "/dev/tty1" } },
  });
  const { stty, calls } = fakeStty("40 100");
  assert.equal(box.terminalColumns({ procRoot, stty, pid: 300 }), 100);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "/dev/tty1");
});

test("T138-11: 端末が 1 つも無ければ undefined を返し、stty は呼ばない", () => {
  const procRoot = fakeProc({
    300: { ppid: 200, fds: { 0: "/dev/null", 1: "pipe:[1]", 2: "socket:[2]" } },
    200: { ppid: 1, fds: { 0: "/tmp/out.log", 1: "/dev/null", 2: "pipe:[3]" } },
    1: { ppid: 0 },
  });
  const { stty, calls } = fakeStty("40 100");
  assert.equal(box.terminalColumns({ procRoot, stty, pid: 300 }), undefined);
  assert.equal(calls.length, 0);
});

test("T138-12: stty が例外を投げても、例外にせず undefined を返す", () => {
  const { stty } = fakeStty(() => {
    throw new Error("stty failed");
  });
  assert.equal(
    box.terminalColumns({ procRoot: chainWithTerminal(), stty, pid: 300 }),
    undefined,
  );
});

test("T138-13: /proc が存在しなくても、例外にせず undefined を返し、stty は呼ばない", () => {
  const { stty, calls } = fakeStty("40 100");
  assert.equal(
    box.terminalColumns({ procRoot: "/no/such/dir", stty, pid: 300 }),
    undefined,
  );
  assert.equal(calls.length, 0);
});

test("T138-14: 自分の stat が壊れていて端末も無ければ、例外にせず undefined を返す", () => {
  const procRoot = fakeProc({ 300: { stat: "garbage" } });
  const { stty, calls } = fakeStty("40 100");
  assert.equal(box.terminalColumns({ procRoot, stty, pid: 300 }), undefined);
  assert.equal(calls.length, 0);
});

test("T138-15: 親をたどる途中で親の stat が無ければ、例外にせず undefined を返す", () => {
  const procRoot = fakeProc({
    300: { ppid: 200 },
    200: { stat: null, noFd: true },
  });
  const { stty } = fakeStty("40 100");
  assert.equal(box.terminalColumns({ procRoot, stty, pid: 300 }), undefined);
});

test("T138-16: 親をたどって pid 1 で終わるとき、止まって undefined を返す", () => {
  const procRoot = fakeProc({ 300: { ppid: 1 }, 1: { ppid: 0 } });
  const { stty } = fakeStty("40 100");
  assert.equal(box.terminalColumns({ procRoot, stty, pid: 300 }), undefined);
});

test("T138-17: 親が循環していても、止まって undefined を返す", () => {
  const { stty } = fakeStty("40 100");
  const cycle = fakeProc({ 300: { ppid: 200 }, 200: { ppid: 300 } });
  assert.equal(
    box.terminalColumns({ procRoot: cycle, stty, pid: 300 }),
    undefined,
  );
  const self = fakeProc({ 5: { ppid: 5 } });
  assert.equal(
    box.terminalColumns({ procRoot: self, stty, pid: 5 }),
    undefined,
  );
});

test("T138-18: 近い親の端末を優先し、最初に取れた値を使う", () => {
  const procRoot = fakeProc({
    300: { ppid: 200, fds: { 0: "/dev/pts/4" } },
    200: { ppid: 1, fds: { 0: "/dev/pts/5" } },
  });
  const { stty, calls } = fakeStty((path) =>
    path === "/dev/pts/4" ? "10 111" : "10 222",
  );
  assert.equal(box.terminalColumns({ procRoot, stty, pid: 300 }), 111);
  assert.deepEqual(
    calls.map((call) => call[0]),
    ["/dev/pts/4"],
  );
});

test("T138-19: stty の戻り値の末尾に改行があっても、列数を読む", () => {
  const { stty } = fakeStty("58 135\n");
  assert.equal(
    box.terminalColumns({ procRoot: chainWithTerminal(), stty, pid: 300 }),
    135,
  );
});

test("T138-20: stty の戻り値が読めない形（空、文字、0 0）なら undefined を返す", () => {
  for (const result of ["", "abc", "0 0"]) {
    const { stty } = fakeStty(result);
    assert.equal(
      box.terminalColumns({ procRoot: chainWithTerminal(), stty, pid: 300 }),
      undefined,
      JSON.stringify(result),
    );
  }
});

test("T138-21: fd のディレクトリが無い行程は飛ばして、親の端末を使う", () => {
  const procRoot = fakeProc({
    300: { ppid: 200, noFd: true },
    200: { ppid: 1, fds: { 1: "/dev/pts/7" } },
  });
  const { stty, calls } = fakeStty("30 90");
  assert.equal(box.terminalColumns({ procRoot, stty, pid: 300 }), 90);
  assert.equal(calls[0][0], "/dev/pts/7");
});

test("T138-22: pid を省略すると、自分のプロセス番号から始める", () => {
  const procRoot = fakeProc({
    [process.pid]: { ppid: 1, fds: { 0: "/dev/pts/4" } },
  });
  const { stty, calls } = fakeStty("24 99");
  assert.equal(box.terminalColumns({ procRoot, stty }), 99);
  assert.equal(calls[0][0], "/dev/pts/4");
});

test("T138-23: 外部コマンドが 1 つも使えなくても、注入した stty だけで列数が取れる", () => {
  const saved = process.env.PATH;
  process.env.PATH = "";
  try {
    const { stty } = fakeStty("58 135");
    assert.equal(
      box.terminalColumns({ procRoot: chainWithTerminal(), stty, pid: 300 }),
      135,
    );
  } finally {
    process.env.PATH = saved;
  }
});

test("T138-24: stat のプロセス名に空白や括弧があっても、本当の親を読む", () => {
  for (const stat of [
    "300 (my (odd) proc) S 200 300 300 0 -1 0",
    "300 (x) S 99 y) S 200 300 300 0 -1 0",
  ]) {
    const procRoot = fakeProc({
      300: { stat },
      200: { ppid: 1, fds: { 0: "/dev/pts/4" } },
    });
    const { stty } = fakeStty("10 77");
    assert.equal(box.terminalColumns({ procRoot, stty, pid: 300 }), 77, stat);
  }
});
