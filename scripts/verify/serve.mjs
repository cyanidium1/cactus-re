// Starts its own production server on :3210 or VERIFY_PORT (LEAD_DRY_RUN=1, so no test lead ever reaches Telegram),
// runs a check, and stops the server. Refuses to reuse a server it did not start.
import { spawn, execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const PORT = Number(process.env.VERIFY_PORT) || 3210; // several checks can run side by side, each on its own port
export const BASE = `http://localhost:${PORT}`;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

async function up() {
  try {
    await fetch(BASE + "/robots.txt", { signal: AbortSignal.timeout(1500) });
    return true;
  } catch {
    return false;
  }
}

// VERIFY_BASE=https://www.example.com runs a read-only check against a deployed site instead.
// lead.mjs must never use it: a deployed site sends real requests to Telegram.
export const LIVE = (process.env.VERIFY_BASE || "").replace(/\/$/, "");
/** Chrome flags for a deployed site: keep the tests out of its analytics. */
export const LIVE_FLAGS = LIVE
  ? ["--host-resolver-rules=MAP *.google-analytics.com 127.0.0.1,MAP *.googletagmanager.com 127.0.0.1,MAP mc.yandex.ru 127.0.0.1,MAP mc.yandex.com 127.0.0.1"]
  : [];

export async function withServer(fn) {
  if (LIVE) {
    if (/lead\.mjs$/.test(process.argv[1] || "")) throw new Error("the lead check never runs against a deployed site");
    return fn(LIVE, () => "");
  }
  if (await up()) throw new Error(`port ${PORT} is already in use: stop that server first (checks need their own dry-run server)`);
  const child = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], {
    cwd: ROOT,
    env: { ...process.env, LEAD_DRY_RUN: "1", NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  const t0 = Date.now();
  while (!(await up())) {
    if (child.exitCode != null || Date.now() - t0 > 60000) throw new Error("server did not start:\n" + log);
    await new Promise((r) => setTimeout(r, 500));
  }
  try {
    return await fn(BASE, () => log);
  } finally {
    if (process.platform === "win32") {
      try {
        execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: "ignore" });
      } catch {}
    } else child.kill("SIGTERM");
  }
}

export function fail(msg) {
  console.error("FAIL: " + msg);
  process.exit(1);
}

export async function get(url, init = {}) {
  const res = await fetch(url, { redirect: "manual", headers: { "accept-language": "ru-RU,ru;q=0.9", ...(init.headers || {}) }, ...init });
  return res;
}

export function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  await withServer(async (base) => {
    console.log("serving " + base + " (Ctrl+C to stop)");
    await new Promise(() => {});
  });
}
