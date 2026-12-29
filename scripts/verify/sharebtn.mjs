// "Share" on cards (large and small) and on the listing page: visible, not covered, does not open the listing,
// hands the right address to the phone's share sheet, copies it on a computer, and is counted.
import puppeteer from "puppeteer-core";
import { mkdtempSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { withServer, fail, LIVE_FLAGS } from "./serve.mjs";
import { groq } from "./sanity.mjs";

const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const SHOTS = ".unlazy/cactus/shots";
mkdirSync(SHOTS, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SITE = "https://www.cactus-realestate.com";
// the dearest listing: the longest price has to fit next to the buttons
const id = await groq(`*[_type=="property" && count(allPhotos) > 3 && defined(price)] | order(price desc)[0]._id`);

await withServer(async (base) => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", "--lang=ru-RU", ...LIVE_FLAGS], userDataDir: mkdtempSync(path.join(os.tmpdir(), "cactus-share-")) });
  try {
    const open = async (url, w, h, phone, small) => {
      const p = await (await browser.createBrowserContext()).newPage();
      const cdp = await p.createCDPSession();
      await cdp.send("Network.enable");
      await cdp.send("Network.setBlockedURLs", { urls: ["*mc.yandex.*", "*googletagmanager.com*", "*google-analytics.com*"] });
      await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1 });
      await p.setExtraHTTPHeaders({ "accept-language": url.startsWith("/en") ? "en" : "ru-RU,ru;q=0.9" });
      await p.evaluateOnNewDocument(() => {
        window.__shared = [];
        window.__copied = [];
        Object.defineProperty(Navigator.prototype, "share", { configurable: true, value: async (d) => void window.__shared.push(d) });
        Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, value: { writeText: async (s) => void window.__copied.push(s) } });
      });
      await p.goto(base + url, { waitUntil: "load" });
      await wait(1200);
      if (small) {
        await p.evaluate(() => [...document.querySelectorAll("button")].find((b) => /мелк|small/i.test((b.getAttribute("aria-label") || "") + b.title))?.click());
        await wait(600);
      }
      return p;
    };
    const check = async (p, scope, listing, pre, phone, label, min) => {
      const before = p.url();
      const el = await p.evaluateHandle((s) => {
        const b = [...document.querySelectorAll(s + " [data-share]")].find((e) => e.getClientRects().length);
        b?.scrollIntoView({ block: "center" });
        return b;
      }, scope);
      if (!el.asElement()) fail(label + ": no visible share button");
      await wait(300);
      const box = await el.evaluate((b) => {
        const r = b.getBoundingClientRect();
        return { w: r.width, h: r.height, right: r.right, hit: b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), side: document.documentElement.scrollWidth - innerWidth };
      });
      if (Math.min(box.w, box.h) < min) fail(label + ": " + box.w + "x" + box.h);
      if (!box.hit) fail(label + ": covered");
      if (box.side > 0) fail(label + ": page scrolls sideways by " + box.side);
      if (phone) await el.asElement().tap(); else await el.asElement().click();
      await wait(400);
      if (p.url() !== before) fail(label + ": left the page for " + p.url());
      const want = SITE + pre + "/property/" + listing;
      const got = await p.evaluate(() => ({ s: window.__shared, c: window.__copied, note: document.querySelector("[data-share-note]")?.textContent }));
      if (phone) {
        if (got.s.at(-1)?.url !== want || !got.s.at(-1)?.title) fail(label + ": shared " + JSON.stringify(got));
      } else {
        if (got.c.at(-1) !== want) fail(label + ": copied " + JSON.stringify(got));
        if (!got.note) fail(label + ": no note after copying");
      }
      const method = phone ? "native" : "copy";
      let hit = false;
      for (let i = 0; i < 30 && !hit; i++) {
        hit = await p.evaluate((l, m) => (window.dataLayer || []).map((a) => [...a]).some((a) => a[1] === "share_click" && a[2]?.listing === l && a[2]?.method === m) && (window.ym?.a || []).some((a) => a[2] === "share_click"), listing, method);
        if (!hit) await wait(100);
      }
      if (!hit) fail(label + ": share_click not sent");
      console.log("ok " + label + (got.note ? " (" + got.note.trim() + ")" : ""));
    };
    const start = (p) => p.evaluate(() => window.dispatchEvent(new Event("scroll")));

    for (const [name, url, w, h, phone, small, pre] of [
      ["phone, large cards", "/", 360, 780, true, false, ""],
      ["phone, small cards", "/", 360, 780, true, true, ""],
      ["tablet", "/", 1024, 768, false, false, ""],
      ["desktop, English", "/en", 1440, 900, false, false, "/en"],
    ]) {
      const p = await open(url, w, h, phone, small);
      await start(p);
      const c = await p.$eval("[data-card]", (el) => el.dataset.cardId);
      // the contact label must not be cut by the extra button
      const cut = await p.$$eval("[data-card] [data-card-contact]", (l) => l.filter((b) => b.scrollWidth > b.clientWidth + 1).length);
      if (cut) fail(name + ": contact button text is cut on " + cut + " cards");
      await check(p, '[data-card-id="' + c + '"]', c, pre, phone, name, 28);
      await p.screenshot({ path: SHOTS + "/share-" + name.replace(/\W+/g, "-") + ".png" });
      await p.close();
    }
    for (const [name, w, h, phone] of [["listing, phone", 360, 780, true], ["listing, desktop", 1440, 900, false]]) {
      const p = await open("/property/" + id, w, h, phone);
      await start(p);
      await check(p, "article", id, "", phone, name, 40);
      await p.screenshot({ path: SHOTS + "/share-" + name.replace(/\W+/g, "-") + ".png" });
      await p.close();
    }
  } finally {
    await browser.close();
  }
  console.log("SHAREBTN_OK");
});
