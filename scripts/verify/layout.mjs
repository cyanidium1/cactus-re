// Real Chrome, local production build: one container per site, everything clickable shows a pointer,
// every card opens its own listing (click and tap), pagination works, the phone contact bar fits and works,
// the menu X sits where the burger was.
import puppeteer from "puppeteer-core";
import { withServer, fail, LIVE_FLAGS } from "./serve.mjs";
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

/** New page in its own clean context (no cookies), analytics blocked, Russian. */
async function fresh(browser) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  const cdp = await p.createCDPSession();
  await cdp.send("Network.enable");
  await cdp.send("Network.setBlockedURLs", { urls: ["*mc.yandex.ru*", "*googletagmanager.com*", "*google-analytics.com*"] });
  await p.setExtraHTTPHeaders({ "accept-language": "ru-RU,ru;q=0.9" });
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
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", "--lang=ru-RU", ...LIVE_FLAGS] });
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

    // Filter popovers (price, area, city, type, sort) open on top of the cards: nothing from a card shows through
    for (const w of [1440, 1024]) {
      await page.emulate({ viewport: { width: w, height: 900, deviceScaleFactor: 1 }, userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/140" });
      await page.goto(base + "/", { waitUntil: "networkidle0" });
      const n = await page.$$eval("main [aria-haspopup]", (els) => els.length);
      if (n < 4) fail(`@${w} expected the filter and sort dropdowns, found ${n}`);
      for (let i = 0; i < n; i++) {
        const btn = (await page.$$("main [aria-haspopup]"))[i];
        await btn.evaluate((el) => { el.scrollIntoView({ block: "start" }); window.scrollBy(0, -90); });
        await btn.click();
        await until(page, async () => btn.evaluate((el) => el.getAttribute("aria-expanded") === "true"), `@${w} dropdown ${i} did not open`);
        const bad = await btn.evaluate((el) => {
          const pop = el.parentElement.querySelector('[role="dialog"], [role="listbox"]');
          if (!pop) return ["no popup element"];
          const r = pop.getBoundingClientRect();
          const out = [];
          for (let kx = 0; kx < 12; kx++) for (let ky = 0; ky < 12; ky++) {
            const x = r.left + 2 + (r.width - 4) * (kx + 0.5) / 12, y = r.top + 2 + (r.height - 4) * (ky + 0.5) / 12;
            if (y < 80 || y > innerHeight - 2) continue;
            const hit = document.elementFromPoint(x, y);
            if (hit && !pop.contains(hit)) out.push(`${Math.round(x)},${Math.round(y)} -> ${hit.tagName.toLowerCase()}.${String(hit.className).slice(0, 40)}`);
          }
          return out;
        });
        if (bad.length) fail(`@${w} dropdown ${i} is covered by page elements: ${bad.slice(0, 4).join(" | ")}`);
        await page.keyboard.press("Escape");
        await btn.evaluate((el) => el.getAttribute("aria-expanded") === "true" && el.click());
      }
    }
    ok("every filter and sort dropdown at 1440 and 1024 opens above the cards: no card badge or button shows through it");

    // Hovering a card zooms its photo slightly; the next photo of the strip must not show at the right edge
    await page.emulate({ viewport: { width: 1440, height: 900, deviceScaleFactor: 1 }, userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/140" });
    await page.goto(base + "/", { waitUntil: "networkidle0" });
    for (const i of [0, 1, 2]) {
      const gal = (await page.$$("[data-card-gallery]"))[i];
      await gal.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await until(page, async () => gal.evaluate((el) => !!el.querySelector('[data-card-photo="1"]')), `card ${i}: the next photo is not mounted, cannot test the hover edge`);
      const box = await gal.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await wait(800);
      const peek = await gal.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const out = [];
        for (const fy of [0.1, 0.3, 0.5, 0.7, 0.9]) for (const dx of [1.5, 3, 5]) {
          const x = r.right - dx, y = r.top + r.height * fy;
          const photo = document.elementsFromPoint(x, y).find((e) => e.hasAttribute("data-card-photo"));
          if (photo && photo.getAttribute("data-card-photo") !== "0") out.push(`${dx}px from the right edge shows photo ${photo.getAttribute("data-card-photo")}`);
        }
        return out;
      });
      if (peek.length) fail(`card ${i} on hover: the next photo peeks in: ${peek.slice(0, 3).join(" | ")}`);
    }
    ok("hovering a card zooms its photo inside its own frame: the next photo never peeks in at the right edge (cards 1-3 at 1440)");

    // Endless feed: "Show more" appends the next 24 in place (fetched ahead), the URL stays;
    // crawlers still get ?page=N links; Back from a listing deep in the feed restores every card and the spot
    await page.goto(base + "/", { waitUntil: "networkidle0" });
    if ((await page.$$("[data-card]")).length !== 24) fail("the first batch is not 24 cards");
    const crawl = await page.$$eval("[data-feed-more] a[href]", (as) => as.map((a) => a.getAttribute("href")));
    if (!crawl.includes("/?page=2") || !crawl.some((h) => /page=\d{2}/.test(h))) fail(`crawlable page links missing: ${crawl.slice(0, 5)}`);
    for (const want of [48, 72]) {
      await page.$eval("[data-show-more]", (a) => a.scrollIntoView({ block: "center" }));
      await wait(1200);
      const t0 = Date.now();
      await page.click("[data-show-more]");
      await until(page, async () => (await page.$$("[data-card]")).length === want, `Show more did not reach ${want} cards`);
      if (want === 72 && Date.now() - t0 > 1500) fail(`the prefetched batch took ${Date.now() - t0} ms to appear`);
    }
    if (new URL(page.url()).search) fail(`Show more changed the URL to ${page.url()}`);
    const ids72 = await page.$$eval("[data-card]", (cs) => cs.map((c) => c.getAttribute("data-card-id")));
    if (new Set(ids72).size !== 72) fail("Show more appended duplicate cards");
    const deep = (await page.$$("[data-card]"))[59];
    await deep.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await wait(400);
    const before = await deep.evaluate((el) => ({ id: el.getAttribute("data-card-id"), top: el.getBoundingClientRect().top }));
    await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }).catch(() => {}), (await deep.$("[data-card-link]")).click()]);
    await until(page, async () => new URL(page.url()).pathname === `/property/${before.id}`, "card 60 did not open");
    await page.goBack({ waitUntil: "networkidle0" });
    await wait(900);
    const after = await page.evaluate((id) => ({ n: document.querySelectorAll("[data-card]").length, top: document.querySelector(`[data-card-id="${id}"]`)?.getBoundingClientRect().top }), before.id);
    if (after.n !== 72 || after.top == null || Math.abs(after.top - before.top) > 6) fail(`Back did not restore the feed: ${JSON.stringify({ before, after })}`);
    ok(`feed: 24 cards, Show more appends 48 and 72 (prefetched batch on screen at once), URL unchanged, ?page=N links for crawlers; Back from card 60 restores 72 cards with it at ${Math.round(after.top)} px (was ${Math.round(before.top)})`);
    // a fresh visit starts a fresh feed; the server still renders ?page=2 for shared links
    page = await fresh(browser);
    await page.emulate({ viewport: { width: 1440, height: 900, deviceScaleFactor: 1 }, userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/140" });
    await page.goto(base + "/", { waitUntil: "networkidle0" });
    if ((await page.$$("[data-card]")).length !== 24) fail("a fresh visit kept the old feed");
    await page.goto(base + "/?page=2", { waitUntil: "networkidle0" });
    if ((await page.$eval("[data-card] [data-card-link]", (a) => a.getAttribute("href"))) === cards[0]) fail("?page=2 shows page 1");
    await page.goto(base + `/property/${propId}`, { waitUntil: "networkidle0" });
    const similar = await page.$$eval("#similar-title ~ * [data-card-link], [aria-labelledby=similar-title] [data-card-link]", (as) => as.map((a) => a.getAttribute("href")));
    if (!similar.length) fail("no similar listings links on a property page");
    await page.$eval(`[aria-labelledby=similar-title] [data-card-link]`, (a) => a.scrollIntoView({ block: "center" }));
    await page.click(`[aria-labelledby=similar-title] [data-card-link]`);
    await until(page, async () => new URL(page.url()).pathname === similar[0], "similar listing did not open");
    ok(`?page=2 renders the second batch; ${similar.length} similar listings open from a listing`);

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
        const kids = [...inner.children].flatMap((k) => (k.matches("[data-messengers]") ? [...k.children] : [k])).map((k) => { const b = k.getBoundingClientRect(); return { l: b.left, r: b.right, h: b.height, t: (k.textContent || "").trim() }; });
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
      const wa = await m.$eval("[data-sticky-bar] [data-messenger=whatsapp]", (a) => a.href);
      if (!/whatsapp|wa\.me/.test(wa) || !decodeURIComponent(wa).includes(`/property/${priciest._id}`)) fail(`@${w} WhatsApp link does not carry the listing: ${wa}`);
      const tg = await m.$eval("[data-sticky-bar] [data-messenger=telegram]", (a) => a.href);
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

    // Phone toolbar: count, sort and the large/small switch on one row, nothing cut; no items-per-page control;
    // the small view puts two cards side by side; tablets (768 px up) get the full filter panel, not the sheet
    for (const w of [360, 375, 412]) {
      const m = await fresh(browser);
      await m.emulate({ viewport: { width: w, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Mobile Safari/537.36" });
      await m.goto(base + "/", { waitUntil: "networkidle0" });
      const bar = await m.$eval("[data-toolbar]", (el) => {
        const sort = el.querySelector('[aria-haspopup="listbox"] span');
        return { h: el.getBoundingClientRect().height, sortCut: sort.scrollWidth > sort.clientWidth + 1, right: el.getBoundingClientRect().right, perPage: /на странице|per page/i.test(el.textContent), toggle: el.querySelectorAll('[data-view]:not([class*="hidden"])').length };
      });
      if (bar.h > 46 || bar.sortCut || bar.perPage || bar.right > w) fail(`@${w} toolbar is not one clean row: ${JSON.stringify(bar)}`);
      await m.click('[data-view="small"]');
      await until(m, async () => new URL(m.url()).searchParams.get("view") === "small", `@${w} small view did not apply`);
      await until(m, async () => m.evaluate(() => { const [a, b] = document.querySelectorAll("[data-card]"); return a && b && Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top) < 2; }), `@${w} small view does not put two cards in a row`);
      const sw = await m.evaluate(() => document.documentElement.scrollWidth);
      if (sw > w) fail(`@${w} small view scrolls sideways (${sw})`);
      const tight = await m.$$eval("[data-card]", (l) => l.slice(0, 6).flatMap((c) => {
        const box = c.getBoundingClientRect(), b = c.querySelector("[data-card-contact]");
        const bad = [b, ...c.querySelectorAll("[data-messenger]")].filter((e) => { const r = e.getBoundingClientRect(); return r.right > box.right || r.left < box.left || r.height < 32; });
        return [...bad.map((e) => e.outerHTML.slice(0, 80)), ...(b.scrollWidth > b.clientWidth + 1 || b.getClientRects().length > 1 ? ["contact label is cut: " + b.clientWidth + "/" + b.scrollWidth] : [])];
      }));
      if (tight.length) fail(`@${w} small card contact row: ${tight.join(" | ")}`);
      await m.$eval("[data-card] [data-messengers]", (e) => e.scrollIntoView({ block: "center" }));
      await m.screenshot({ path: `.unlazy/cactus/shots/small-${w}.png` });
      await m.close();
    }
    for (const w of [768, 944]) {
      const tb = await fresh(browser);
      await tb.emulate({ viewport: { width: w, height: 900, deviceScaleFactor: 1 }, userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/140" });
      await tb.goto(base + "/", { waitUntil: "networkidle0" });
      const vis = await tb.evaluate(() => ({ sheetBtn: !!document.querySelector("[data-open-filters]")?.offsetParent, panel: [...document.querySelectorAll("[data-catalog-filters]")].filter((e) => e.offsetParent).length, selects: [...document.querySelectorAll('main [aria-haspopup]')].filter((e) => e.offsetParent).length }));
      if (vis.sheetBtn || vis.selects < 4) fail(`@${w} tablet shows the phone filter sheet instead of the full panel: ${JSON.stringify(vis)}`);
      await tb.close();
    }
    ok("phone toolbar is one row at 360/375/412 (count, full sort label, large/small switch, no items-per-page); small view = two cards per row; tablets 768/944 get the full filter panel");
  } finally {
    await browser.close();
  }
  console.log("LAYOUT_OK");
});
