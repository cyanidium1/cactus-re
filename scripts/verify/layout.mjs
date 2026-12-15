// Real Chrome, local production build: one container per site, everything clickable shows a pointer,
// every card opens its own listing (click and tap), pagination works, the phone contact bar fits and works,
// the menu X sits where the burger was.
import puppeteer from "puppeteer-core";
import { withServer, fail } from "./serve.mjs";
import { groq } from "./sanity.mjs";

const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (m) => console.log("ok " + m);

const propId = await groq(`*[_type=="property" && count(allPhotos) > 3] | order(_createdAt desc)[0]._id`);
// longest price string = hardest case for the phone bar
const priciest = await groq(`*[_type=="property" && defined(price)] | order(price desc)[0]{_id, price}`);

async function until(p, fn, what, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn()) return;
    await wait(100);
  }
  fail(`${what} (waited ${ms} ms) on ${p.url()}`);
}

/** New page in its own clean context (no cookies), analytics blocked, Russian, splash already seen. */
async function fresh(browser) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  const cdp = await p.createCDPSession();
  await cdp.send("Network.enable");
  await cdp.send("Network.setBlockedURLs", { urls: ["*mc.yandex.ru*", "*googletagmanager.com*", "*google-analytics.com*"] });
  await p.setExtraHTTPHeaders({ "accept-language": "ru-RU,ru;q=0.9" });
  await p.evaluateOnNewDocument(() => localStorage.setItem("cactus-splash", "1"));
  return p;
}

async function containers(page, label) {
  const r = await page.evaluate(() => {
    const edges = [];
    for (const el of document.querySelectorAll(".container-x")) {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height || getComputedStyle(el).visibility === "hidden") continue;
      const cs = getComputedStyle(el);
      edges.push({ l: Math.round(b.left + parseFloat(cs.paddingLeft)), r: Math.round(b.right - parseFloat(cs.paddingRight)), what: (el.closest("header,footer,main,[data-sticky-bar]")?.tagName || "?") + " " + el.className.split(" ").slice(1, 3).join(" ") });
    }
    return edges;
  });
  if (r.length < 3) fail(`${label}: only ${r.length} containers found`);
  const L = new Set(r.map((e) => e.l)), R = new Set(r.map((e) => e.r));
  if (Math.max(...L) - Math.min(...L) > 1 || Math.max(...R) - Math.min(...R) > 1) fail(`${label}: container edges differ: ${JSON.stringify(r)}`);
  // nothing inside main pokes out of the container (except full-bleed media/scrollers)
  const out = await page.evaluate((left, right) => {
    const bad = [];
    for (const el of document.querySelectorAll("main .container-x *")) {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      if (el.closest("[data-bleed], [data-gallery-strip], .overflow-x-auto, .snap-x, [role=dialog]")) continue;
      if (getComputedStyle(el).position === "fixed") continue;
      // clipped by a parent with overflow: the parent is checked itself
      let clipped = false;
      for (let a = el.parentElement; a && !a.classList.contains("container-x"); a = a.parentElement) if (getComputedStyle(a).overflowX !== "visible") { clipped = true; break; }
      if (clipped) continue;
      if (b.left < left - 1 || b.right > right + 1) bad.push(`${el.tagName}.${String(el.className).slice(0, 50)} ${Math.round(b.left)}-${Math.round(b.right)}`);
    }
    return bad.slice(0, 5);
  }, Math.min(...L), Math.max(...R));
  if (out.length) fail(`${label}: elements outside the container: ${out.join(" | ")}`);
  return [...L][0];
}

async function pointers(page, label) {
  const bad = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll("a[href], button, [role=button], [role=option], [role=tab], summary, label:has(input), select")) {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height || el.disabled || el.getAttribute("aria-disabled") === "true") continue;
      if (getComputedStyle(el).cursor !== "pointer") out.push(`${el.tagName} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}" cursor=${getComputedStyle(el).cursor}`);
    }
    return out;
  });
  if (bad.length) fail(`${label}: clickable without pointer cursor: ${bad.slice(0, 6).join(" | ")}`);
}

await withServer(async (base) => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", "--lang=ru-RU"] });
  try {
    let page = await fresh(browser);

    const urls = ["/", "/?isGrid=false", `/property/${propId}`, "/contact", "/privacy", "/en", `/en/property/${propId}`, "/no-such-page"];
    for (const [w, h, mobile] of [[1440, 900, false], [1024, 768, false], [768, 1024, true], [375, 812, true], [360, 780, true]]) {
      await page.emulate({ viewport: { width: w, height: h, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 }, userAgent: mobile ? "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Mobile Safari/537.36" : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36" });
      const lefts = new Set();
      for (const u of urls) {
        await page.goto(base + u, { waitUntil: "networkidle0" });
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await wait(150);
        lefts.add(await containers(page, `${u} @${w}`));
        if (!mobile) await pointers(page, `${u} @${w}`);
      }
      if (lefts.size > 1) fail(`@${w}: container left edge differs between pages: ${[...lefts]}`);
    }
    ok("one container: header, content, footer and phone bar share both edges on every page at 1440/1024/768/375/360, nothing pokes out");
    ok("every link, button, option and tab shows a pointer cursor (desktop pages)");

    // the /en visits above set NEXT_LOCALE=en: the Russian checks get a clean context
    page = await fresh(browser);
    // Every card on page 1 links to its own listing; clicking the card body opens it (desktop)
    await page.emulate({ viewport: { width: 1440, height: 900, deviceScaleFactor: 1 }, userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/140" });
    await page.goto(base + "/", { waitUntil: "networkidle0" });
    const cards = await page.$$eval("[data-card]", (els) => els.map((c) => c.querySelector("[data-card-link]")?.getAttribute("href")));
    if (cards.length < 12 || cards.some((h) => !/^\/property\/[\w-]+$/.test(h || ""))) fail(`cards without a listing link: ${JSON.stringify(cards)}`);
    if (new Set(cards).size !== cards.length) fail("two cards link to the same listing");
    for (const i of [0, 5, cards.length - 1]) {
      await page.goto(base + "/", { waitUntil: "networkidle0" });
      const card = (await page.$$("[data-card]"))[i];
      await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
      const title = await card.$("h3, h2, [data-card-title]");
      await (title || card).click();
      await until(page, async () => new URL(page.url()).pathname === cards[i], `card ${i} click did not open ${cards[i]}`);
      await page.waitForSelector("h1");
    }
    ok(`all ${cards.length} cards on page 1 link to their own listing; clicking cards 1, 6 and ${cards.length} opens them`);

    // Pagination goes to page 2 with other cards; similar listings on a property page open too
    await page.goto(base + "/", { waitUntil: "networkidle0" });
    await page.$eval('a[href*="page=2"]', (a) => a.scrollIntoView({ block: "center" }));
    await page.click('a[href*="page=2"]');
    await until(page, async () => new URL(page.url()).searchParams.get("page") === "2", "pagination link did not open page 2");
    await until(page, async () => (await page.$eval("[data-card] [data-card-link]", (a) => a.getAttribute("href"))) !== cards[0], "page 2 shows the same cards");
    await page.goto(base + `/property/${propId}`, { waitUntil: "networkidle0" });
    const similar = await page.$$eval("#similar-title ~ * [data-card-link], [aria-labelledby=similar-title] [data-card-link]", (as) => as.map((a) => a.getAttribute("href")));
    if (!similar.length) fail("no similar listings links on a property page");
    await page.$eval(`[aria-labelledby=similar-title] [data-card-link]`, (a) => a.scrollIntoView({ block: "center" }));
    await page.click(`[aria-labelledby=similar-title] [data-card-link]`);
    await until(page, async () => new URL(page.url()).pathname === similar[0], "similar listing did not open");
    ok(`pagination opens page 2 with other cards; ${similar.length} similar listings open from a listing`);

    // Phone: tap a card -> listing; contact bar fits at 360 with the priciest listing, buttons >= 44px, both open their windows
    const m = await fresh(browser);
    for (const w of [360, 412]) {
      await m.emulate({ viewport: { width: w, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Mobile Safari/537.36" });
      await m.goto(base + "/", { waitUntil: "networkidle0" });
      const href = await m.$eval("[data-card] [data-card-link]", (a) => a.getAttribute("href"));
      await m.$eval("[data-card] h3, [data-card] [data-card-link]", (el) => el.scrollIntoView({ block: "center" }));
      const tb = await m.$eval("[data-card] h3", (el) => { const b = el.getBoundingClientRect(); return { x: b.x + 20, y: b.y + b.height / 2 }; });
      await m.touchscreen.tap(tb.x, tb.y);
      await until(m, async () => new URL(m.url()).pathname === href, `@${w} tapping a card title did not open ${href}`);

      await m.goto(base + `/property/${priciest._id}`, { waitUntil: "networkidle0" });
      const bar = await m.$eval("[data-sticky-bar]", (el) => {
        const inner = el.firstElementChild;
        const ib = inner.getBoundingClientRect();
        const cs = getComputedStyle(inner);
        const kids = [...inner.children].map((k) => { const b = k.getBoundingClientRect(); return { l: b.left, r: b.right, h: b.height, t: (k.textContent || "").trim() }; });
        return { visible: el.getBoundingClientRect().bottom <= innerHeight + 1, inL: ib.left + parseFloat(cs.paddingLeft), inR: ib.right - parseFloat(cs.paddingRight), kids, overflow: inner.scrollWidth > inner.clientWidth + 1 };
      });
      if (!bar.visible) fail(`@${w} sticky bar is off screen`);
      if (bar.overflow || bar.kids.some((k) => k.l < bar.inL - 1 || k.r > bar.inR + 1)) fail(`@${w} sticky bar does not fit: ${JSON.stringify(bar)}`);
      for (let i = 0; i < bar.kids.length; i++) for (let j = i + 1; j < bar.kids.length; j++) if (bar.kids[i].r > bar.kids[j].l + 1) fail(`@${w} sticky bar items overlap: ${JSON.stringify(bar.kids)}`);
      const priceH = await m.$eval("[data-sticky-bar] p", (el) => el.getBoundingClientRect().height);
      if (priceH > 26) fail(`@${w} price wraps onto two lines in the sticky bar (${priceH}px)`);
      const btns = bar.kids.slice(1);
      if (btns.length !== 3 || btns.some((b) => b.h < 44)) fail(`@${w} sticky bar needs WhatsApp, Telegram and Связаться, each >= 44px: ${JSON.stringify(btns)}`);
      if (btns[2].t !== "Связаться") fail(`@${w} sticky bar button says "${btns[2].t}", not "Связаться"`);
      const wa = await m.$eval("[data-sticky-whatsapp]", (a) => a.href);
      if (!/whatsapp|wa\.me/.test(wa) || !decodeURIComponent(wa).includes(`/property/${priciest._id}`)) fail(`@${w} WhatsApp link does not carry the listing: ${wa}`);
      const tg = await m.$eval("[data-sticky-telegram]", (a) => a.href);
      if (!/^https:\/\/t\.me\//.test(tg)) fail(`@${w} Telegram link: ${tg}`);
      await m.tap("[data-sticky-bar] .btn-primary");
      await until(m, async () => m.evaluate(() => !!document.querySelector('[role=dialog] input[type="tel"], [role=dialog] input[name="phone"]')), `@${w} request button did not open the form`);
      await m.keyboard.press("Escape");
      await wait(300);
      await m.screenshot({ path: `.unlazy/cactus/shots/sticky-${w}.png` });
    }
    ok(`phone 360/412: tapping a card opens it; the contact bar fits with the priciest listing (€ ${priciest.price.toLocaleString("en-US")}), WhatsApp (with the listing link), Telegram and «Связаться» are >= 44px; «Связаться» opens the request form`);

    // Menu: X exactly where the burger is (phone and desktop)
    for (const [w, mobile] of [[375, true], [1440, false]]) {
      await m.emulate({ viewport: { width: w, height: 800, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 }, userAgent: "Mozilla/5.0 Chrome/140" + (mobile ? " Mobile" : "") });
      await m.goto(base + "/", { waitUntil: "networkidle0" });
      const burger = await m.$eval('header button[aria-label="Меню"]', (b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.width]; });
      await m.click('header button[aria-label="Меню"]');
      await until(m, async () => m.evaluate(() => !!document.querySelector('[role=dialog][aria-label="Меню"] button[aria-label]')), "menu did not open");
      await wait(400);
      const x = await m.$eval('[role=dialog][aria-label="Меню"] button[aria-label="Закрыть"]', (b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.width]; });
      if (x.some((v, i) => Math.abs(v - burger[i]) > 1)) fail(`@${w} menu X ${x} is not where the burger ${burger} was`);
      await m.click('[role=dialog][aria-label="Меню"] button[aria-label="Закрыть"]');
      await until(m, async () => m.evaluate(() => !document.querySelector('[role=dialog][aria-label="Меню"]')), "menu did not close");
    }
    ok("menu: the X opens exactly on the burger spot at 375 and 1440 and closes the drawer");
  } finally {
    await browser.close();
  }
  console.log("LAYOUT_OK");
});
