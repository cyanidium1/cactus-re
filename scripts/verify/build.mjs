import { spawnSync } from "node:child_process";
import { statSync, readFileSync } from "node:fs";

const t0 = Date.now();
const tsc = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "--noEmit", "-p", "."], { encoding: "utf8" });
if (tsc.status !== 0) {
  console.error(tsc.stdout, tsc.stderr);
  console.error("FAIL: typecheck");
  process.exit(1);
}
const build = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { encoding: "utf8", maxBuffer: 64 << 20 });
const out = (build.stdout || "") + (build.stderr || "");
const buildId = statSync(".next/BUILD_ID", { throwIfNoEntry: false });
const fresh = buildId && buildId.mtimeMs >= t0;
// On Windows Node sometimes trips a libuv assertion while exiting after a good build; judge by output + BUILD_ID.
const ok = /Compiled successfully/.test(out) && /Route \(app\)/.test(out) && !/Failed to compile|Build error|Type error/i.test(out) && fresh;
if (!ok) {
  console.error(out.slice(-4000));
  console.error(`FAIL: build (exit ${build.status}, fresh BUILD_ID ${Boolean(fresh)})`);
  process.exit(1);
}
console.log(`typecheck ok; next build ok; BUILD_ID ${readFileSync(".next/BUILD_ID", "utf8").trim()}`);
console.log("BUILD_VERIFIED");
