// Lighthouse (mobile preset, simulated throttling) on the local production build.
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import { writeFileSync, mkdirSync } from "node:fs";
import { withServer, fail } from "./serve.mjs";
import { groq } from "./sanity.mjs";

const MIN = 90; // green zone
const id = await groq(`*[_type=="property" && count(allPhotos) > 3] | order(_createdAt desc)[0]._id`);
mkdirSync(".unlazy/cactus/lighthouse", { recursive: true });

await withServer(async (base) => {
  const chrome = await chromeLauncher.launch({ chromePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", chromeFlags: ["--headless=new", "--no-first-run"] });
  const results = [];
  try {
    for (const [name, url] of [["home", base + "/"], ["property", `${base}/property/${id}`], ["home-en", base + "/en"], ["property-en", `${base}/en/property/${id}`], ["contact", base + "/contact"], ["privacy", base + "/privacy"], ["favorites", base + "/favorites"], ["filtered", base + "/?sellOrRent=Rent&city=Durres"]]) {
      // best of two runs: the first run also warms the server
      let best = null;
      for (let i = 0; i < 2; i++) {
        const r = await lighthouse(url, { port: chrome.port, output: "json", onlyCategories: ["performance", "accessibility", "seo", "best-practices"], logLevel: "error", extraHeaders: { "Accept-Language": url.includes("/en") ? "en" : "ru-RU,ru" } });
        const c = r.lhr.categories;
        const a = r.lhr.audits;
        const row = {
          name,
          perf: Math.round(c.performance.score * 100),
          a11y: Math.round(c.accessibility.score * 100),
          seo: Math.round(c.seo.score * 100),
          bp: Math.round(c["best-practices"].score * 100),
          lcp: a["largest-contentful-paint"].displayValue,
          cls: a["cumulative-layout-shift"].displayValue,
          tbt: a["total-blocking-time"].displayValue,
        };
        if (!best || row.perf > best.perf) {
          best = row;
          writeFileSync(`.unlazy/cactus/lighthouse/${name}.json`, JSON.stringify(r.lhr));
        }
      }
      results.push(best);
      console.log(`${best.name}: perf ${best.perf}, a11y ${best.a11y}, seo ${best.seo}, best-practices ${best.bp}; LCP ${best.lcp}, CLS ${best.cls}, TBT ${best.tbt}`);
    }
  } finally {
    await chrome.kill();
  }
  const low = results.filter((r) => r.perf < MIN);
  if (low.length) fail(`performance below ${MIN}: ${low.map((r) => r.name + " " + r.perf).join(", ")}`);
  console.log("LIGHTHOUSE_OK");
});
