import { withServer, fail } from "./serve.mjs";

await withServer(async (base) => {
  const [localRes, liveRes] = await Promise.all([fetch(base + "/api/xml-data"), fetch("https://www.cactus-realestate.com/api/xml-data")]);
  if (localRes.status !== 200) fail("local status " + localRes.status);
  if (liveRes.status !== 200) fail("live status " + liveRes.status);
  const ct = localRes.headers.get("content-type") || "";
  if (!ct.startsWith("application/xml")) fail("local content-type " + ct);
  const a = Buffer.from(await localRes.arrayBuffer());
  const b = Buffer.from(await liveRes.arrayBuffer());
  const objects = (a.toString("utf8").match(/<object>/g) || []).length;
  console.log(`local ${a.length} bytes, live ${b.length} bytes, ${objects} objects`);
  if (objects < 100) fail("too few objects in feed: " + objects);
  if (!a.equals(b)) {
    const n = Math.min(a.length, b.length);
    let i = 0;
    while (i < n && a[i] === b[i]) i++;
    fail(`first difference at byte ${i}:\nlocal: ${a.subarray(Math.max(0, i - 120), i + 120)}\nlive:  ${b.subarray(Math.max(0, i - 120), i + 120)}`);
  }
  console.log("XML_IDENTICAL");
});
