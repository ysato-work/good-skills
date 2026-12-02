import { execFileSync, spawnSync } from "node:child_process";

export function gitAvailable() {
  return spawnSync("git", ["--version"], { stdio: "ignore" }).status === 0;
}

export function requireGit() {
  if (!gitAvailable()) {
    const error = new Error("git が無い");
    /** @type {any} */ (error).code = "GIT_MISSING";
    throw error;
  }
}

export function git(args, opts) {
  requireGit();
  return execFileSync("git", args, opts);
}

export function gitSpawn(args, opts) {
  requireGit();
  return spawnSync("git", args, opts);
}

export function gitTest(nodeTest) {
  return (name, options, fn) => {
    if (typeof name === "function") {
      fn = name;
      name = undefined;
      options = undefined;
    } else if (typeof options === "function") {
      fn = options;
      options = undefined;
    } else if (typeof fn !== "function") {
      return options === undefined ? nodeTest(name) : nodeTest(name, options);
    }
    const wrapped = (t) => {
      const skip = (error) => {
        if (error?.code !== "GIT_MISSING") return false;
        t.skip("git が無い");
        return true;
      };
      try {
        const result = fn(t);
        if (result && typeof result.then === "function") {
          return result.then(undefined, (error) => {
            if (!skip(error)) throw error;
          });
        }
      } catch (error) {
        if (!skip(error)) throw error;
      }
    };
    if (name === undefined) return nodeTest(wrapped);
    if (options === undefined) return nodeTest(name, wrapped);
    return nodeTest(name, options, wrapped);
  };
}
