import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const fail = (m) => (console.error("FAIL: " + m), process.exit(1));
const cfg = readFileSync("sanity/config/clientConfig.ts", "utf8");
const inCode = (/token:\s*["'`](sk[A-Za-z0-9]{40,})["'`]/.exec(cfg) || [])[1];
if (!inCode) fail("token not found in sanity/config/clientConfig.ts");
let env = "";
try {
  env = readFileSync(".env.local", "utf8");
} catch {
  fail(".env.local missing");
}
const inEnv = (/^SANITY_WRITE_TOKEN=["']?([^"'\r\n]+)/m.exec(env) || [])[1];
if (inEnv !== inCode) fail("SANITY_WRITE_TOKEN in .env.local differs from the token in clientConfig.ts");
try {
  execSync("git check-ignore -q .env.local");
} catch {
  fail(".env.local is not git-ignored");
}
const res = await fetch("https://e3a1f8cg.api.sanity.io/v2024-01-08/users/me", { headers: { authorization: `Bearer ${inCode}` } });
const me = await res.json();
if (res.status !== 200 || !me.id) fail("Sanity rejected the token: " + res.status);
const acl = await fetch("https://e3a1f8cg.api.sanity.io/v2024-01-08/projects/e3a1f8cg/datasets", { headers: { authorization: `Bearer ${inCode}` } });
console.log(`token ${inCode.slice(0, 8)}… in clientConfig.ts and .env.local (git-ignored); Sanity API accepts it (robot ${me.id}, datasets ${acl.status})`);
console.log("TOKEN_KEPT");
