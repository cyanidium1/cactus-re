import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { withServer, fail, get } from "./serve.mjs";
import { groq } from "./sanity.mjs";

// 1) No short ISR timers anywhere in src (positive control first: the detector must catch a bad line).
const RE = /revalidate\s*(?:=|:)\s*(\d+)/g;
const tooShort = (text) => [...text.matchAll(RE)].map((m) => Number(m[1])).filter((n) => n < 21600);
if (tooShort("export const revalidate = 300; fetch(u, { next: { revalidate: 3600 } })").length !== 2) fail("detector self-test failed");
const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = path.join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx|js|mjs)$/.test(f)) files.push(p);
  }
};
walk("src");
for (const f of files) {
  const bad = tooShort(readFileSync(f, "utf8"));
  if (bad.length) fail(`${f}: revalidate ${bad.join(",")} < 21600`);
}

// 2) Pages use Sanity CDN images with width + auto=format and never /_next/image
const [id] = await groq(`*[_type=="property" && count(allPhotos) > 2] | order(_createdAt desc)[0..0]._id`);
await withServer(async (base) => {
  for (const p of ["/", "/en", `/property/${id}`, "/?isGrid=false"]) {
    const html = await (await get(base + p)).text();
    if (html.includes("/_next/image")) fail(`${p} uses /_next/image`);
    const imgs = [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
    const sanity = imgs.filter((s) => s.startsWith("https://cdn.sanity.io/images/"));
    if (!sanity.length) fail(`${p}: no Sanity CDN images`);
    const bad = sanity.filter((s) => !/[?&]w=\d+/.test(s) || !/auto=format/.test(s));
    if (bad.length) fail(`${p}: Sanity image without w/auto=format: ${bad[0]}`);
    console.log(`ok ${p}: ${sanity.length} Sanity CDN images, 0 /_next/image`);
  }
  // hero files are small webp
  for (const n of [1, 2, 3]) {
    const s = statSync(`public/images/hero/slider${n}-640.webp`).size;
    if (s > 80 * 1024) fail(`hero ${n} mobile file is ${s} bytes`);
  }
  console.log(`checked ${files.length} source files: no revalidate under 21600`);
  console.log("IMAGES_CACHE_OK");
});
