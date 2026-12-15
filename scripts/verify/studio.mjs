import { spawnSync, execSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

const fail = (m) => (console.error("FAIL: " + m), process.exit(1));
const installed = JSON.parse(readFileSync("sanity/node_modules/sanity/package.json", "utf8")).version;
const latest = execSync("npm view sanity version", { encoding: "utf8" }).trim();
if (installed !== latest) fail(`studio has sanity ${installed}, latest is ${latest}`);
const cfg = readFileSync("sanity/sanity.config.ts", "utf8");
if (!/ruKZLocale\(/.test(cfg)) fail("Russian studio locale is not enabled");
const t0 = Date.now();
const tsc = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "--noEmit", "-p", "."], { cwd: "sanity", encoding: "utf8" });
if (tsc.status !== 0) fail("studio typecheck:\n" + tsc.stdout);
const build = spawnSync(process.execPath, ["node_modules/sanity/bin/sanity", "build", "--yes"], { cwd: "sanity", encoding: "utf8" });
const out = (build.stdout || "") + (build.stderr || "");
const index = statSync("sanity/dist/index.html", { throwIfNoEntry: false });
if (build.status !== 0 || !index || index.mtimeMs < t0) fail("sanity build failed:\n" + out.slice(-3000));
console.log(`sanity ${installed} (latest), Russian locale on, typecheck ok, build ok`);
console.log("STUDIO_BUILD_OK");
