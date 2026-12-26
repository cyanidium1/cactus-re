// Real Chrome (puppeteer-core) against the local production build, desktop 1440 and phone 375.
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
const log = [];
const ok = (m) => (log.push("ok " + m), console.log("ok " + m));

async function waitUrl(page, test, what, ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (test(new URL(page.url()))) return;
    await wait(100);
  }
  fail(`${what}: URL is ${page.url()}`);
}
async function count(page) {
  await page.waitForSelector("[data-results-count]");
  return page.$eval("[data-results-count]", (el) => Number((el.textContent.match(/\d+/) || [])[0]));
}
async function settled(page) {
  // wait for the transition (aria-busy) to finish
  await page.waitForFunction(() => !document.querySelector('[data-results][aria-busy="true"]'), { timeout: 15000 }).catch(() => {});
  await wait(250);
}
async function noSideScroll(page, label) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  if (r.sw > r.w) fail(`${label}: page scrolls sideways (${r.sw} > ${r.w})`);
}

const [rentCount] = await Promise.all([groq(`count(*[_type=="property" && sellOrRent->value=="Rent"])`)]);
const propId = await groq(`*[_type=="property" && count(allPhotos) > 3] | order(_createdAt desc)[0]._id`);

// Test visits must not reach the client's GA / Metrika (and Webvisor stalls puppeteer's DOM polling).
async function until(p, sel, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await p.evaluate((q) => !!document.querySelector(q), sel)) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  fail("not found within " + ms + " ms: " + sel);
}

async function blockAnalytics(p) {
  const cdp = await p.createCDPSession();
  await cdp.send("Network.enable");
  await cdp.send("Network.setBlockedURLs", { urls: ["*mc.yandex.ru*", "*googletagmanager.com*", "*google-analytics.com*"] });
}

await withServer(async (base) => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    userDataDir: mkdtempSync(path.join(os.tmpdir(), "cactus-ui-")),
    args: ["--no-first-run", "--no-default-browser-check", "--lang=ru-RU", ...LIVE_FLAGS],
  });
  try {
    /* ------------------------------ Desktop 1440 ------------------------------ */
    const page = await browser.newPage();
    await blockAnalytics(page);
    await page.setViewport({ width: 1440, height: 900 });
    await page.setExtraHTTPHeaders({ "accept-language": "ru-RU,ru;q=0.9" });

    // No startup loader: the catalog paints straight away, on the first visit too
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    const loader = await page.evaluate(() => ({
      el: !!document.querySelector(".splash, [class*='splash']"),
      cls: document.documentElement.className.includes("splash"),
    }));
    if (loader.el || loader.cls) fail("startup loader still on the page: " + JSON.stringify(loader));
    ok("no startup loader: the catalog shows at once");
    // visiting /en stores the EN choice in a cookie ("/" would then open /en); start the rest in Russian
    await page.deleteCookie({ name: "NEXT_LOCALE", url: base });

    await page.goto(base + "/", { waitUntil: "networkidle2" });
    await page.screenshot({ path: `${SHOTS}/home-1440.png` });
    await noSideScroll(page, "home 1440");

    // Card photo arrows
    const card = await page.$("[data-card]");
    await card.hover();
    await page.click("[data-card] [data-card-next]");
    await wait(450);
    const moved = await page.$eval("[data-card] [data-card-gallery] > div", (el) => el.style.transform);
    if (!/-100%/.test(moved)) fail("card arrow did not switch the photo: " + moved);
    if (new URL(page.url()).pathname !== "/") fail("card arrow navigated away");
    ok("card photo switches with the arrow, page stays");

    // Hover glow without moving the card
    const box1 = await card.boundingBox();
    await card.hover();
    await wait(400);
    const box2 = await card.boundingBox();
    if (Math.abs(box1.y - box2.y) > 0.5) fail("card moves on hover");
    ok("card hover glows without moving");

    // Expand -> fullscreen viewer without leaving the catalog
    await page.click("[data-card] [data-card-expand]");
    await page.waitForSelector("[data-lightbox]", { timeout: 10000 });
    const lb = await page.$eval("[data-lightbox]", (el) => {
      const s = getComputedStyle(el);
      return { z: Number(s.zIndex), bg: s.backgroundColor, counter: el.querySelector("[data-lightbox-counter]").textContent.trim() };
    });
    if (lb.z < 100 || lb.bg !== "rgb(0, 0, 0)") fail("viewer ground is not opaque/above header: " + JSON.stringify(lb));
    if (!/^2 \/ \d+$/.test(lb.counter.replace(/\s+/g, " "))) fail("viewer did not open at the photo shown on the card: " + lb.counter);
    await page.click("[data-lightbox-next]");
    await wait(200);
    const c2 = await page.$eval("[data-lightbox-counter]", (el) => el.textContent.replace(/\s+/g, " ").trim());
    if (!/^3 \/ \d+$/.test(c2)) fail("viewer next did not advance: " + c2);
    await page.screenshot({ path: `${SHOTS}/lightbox-1440.png` });
    await page.keyboard.press("Escape");
    await wait(400);
    if (await page.$("[data-lightbox]")) fail("Esc did not close the viewer");
    if (new URL(page.url()).pathname !== "/") fail("viewer changed the page: " + page.url());
    ok("expand opens a fullscreen viewer on the catalog (opaque, above header), arrows + Esc work");

    // Mouse drag on the photo turns it (desktop "swipe"), does not open the listing
    {
      const g2 = await page.$("[data-card] [data-card-gallery]");
      const b = await g2.boundingBox();
      const t0 = await g2.evaluate((el) => el.querySelector(":scope > div").style.transform);
      const y2 = b.y + b.height / 2;
      await page.mouse.move(b.x + b.width * 0.65, y2);
      await page.mouse.down();
      for (let k = 1; k <= 10; k++) await page.mouse.move(b.x + b.width * 0.65 - k * 14, y2);
      await page.mouse.up();
      await wait(500);
      const t1 = await g2.evaluate((el) => el.querySelector(":scope > div").style.transform);
      if (t1 === t0) fail("mouse drag did not turn the card photo: " + t1);
      if (new URL(page.url()).pathname !== "/") fail("mouse drag opened the listing");
      // trackpad: horizontal wheel turns one photo
      await page.mouse.move(b.x + b.width / 2, y2);
      await page.mouse.wheel({ deltaX: 120 });
      await wait(500);
      const t2 = await g2.evaluate((el) => el.querySelector(":scope > div").style.transform);
      if (t2 === t1) fail("trackpad swipe (horizontal wheel) did not turn the card photo");
      ok("desktop: mouse drag and trackpad swipe turn card photos without opening the listing");
    }

    // Filters update URL and results
    await page.evaluate(() => [...document.querySelectorAll('.md\\:block [role="radio"]')].find((b) => /Аренда/.test(b.textContent)).click());
    await waitUrl(page, (u) => u.searchParams.get("sellOrRent") === "Rent", "deal filter");
    await settled(page);
    if ((await count(page)) !== rentCount) fail(`rent count ${await count(page)} != ${rentCount}`);
    // price preset
    await page.evaluate(() => [...document.querySelectorAll(".md\\:block button")].find((b) => b.previousElementSibling?.textContent === "Цена").click());
    await page.waitForSelector('[role="dialog"][aria-label="Цена"]');
    await page.evaluate(() => [...document.querySelectorAll('[role="dialog"][aria-label="Цена"] .chip')].find((b) => /^до 500/.test(b.textContent.trim())).click());
    await waitUrl(page, (u) => u.searchParams.get("maxPrice") === "500", "price preset");
    await settled(page);
    const nPrice = await count(page);
    // area typed + Enter
    await page.evaluate(() => [...document.querySelectorAll(".md\\:block button")].find((b) => b.previousElementSibling?.textContent === "Площадь").click());
    await page.waitForSelector("#pop-area-min");
    await page.type("#pop-area-min", "40");
    await page.keyboard.press("Enter");
    await waitUrl(page, (u) => u.searchParams.get("minArea") === "40", "area input");
    await settled(page);
    // rooms chip
    await page.evaluate(() => [...document.querySelectorAll('.md\\:block [role="group"] .chip')].find((b) => /^1\+1/.test(b.textContent.trim())).click());
    await waitUrl(page, (u) => u.searchParams.get("rooms") === "1", "rooms chip");
    await settled(page);
    const nAll = await count(page);
    const expect = await groq(`count(*[_type=="property" && sellOrRent->value=="Rent" && price <= 500 && areaActual >= 40 && string::startsWith(roomsEnglish, "1")])`);
    if (nAll !== expect) fail(`combined filters show ${nAll}, GROQ says ${expect}`);
    ok(`deal/price/area/rooms filters update URL and results (${rentCount} -> ${nPrice} -> ${nAll})`);

    // Sort listbox (custom, not native select)
    if (await page.$("select")) fail("a native <select> is on the page");
    await page.goto(base + "/?sellOrRent=Sell", { waitUntil: "networkidle2" });
    await page.evaluate(() => document.querySelector('[aria-haspopup="listbox"][aria-label^="Сортировка"]').click());
    await page.waitForSelector('[role="listbox"]');
    await page.evaluate(() => [...document.querySelectorAll('[role="option"]')].find((o) => /дешевле/.test(o.textContent)).click());
    await waitUrl(page, (u) => u.searchParams.get("sort") === "price-asc", "sort");
    ok("sort uses the site's own listbox and updates the URL");

    // Pagination -> page 2, then Back from a property returns to the same URL and scroll
    await page.goto(base + "/?sellOrRent=Sell&page=2", { waitUntil: "networkidle2" });
    await waitUrl(page, (u) => u.searchParams.get("page") === "2", "page 2");
    await settled(page);
    const listUrl = page.url();
    const links = await page.$$("[data-card-link]");
    const target = links[7];
    await target.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await wait(300);
    const y0 = await page.evaluate(() => window.scrollY);
    await Promise.all([page.waitForNavigation({ waitUntil: "networkidle2" }).catch(() => {}), target.click()]);
    await waitUrl(page, (u) => u.pathname.startsWith("/property/"), "card opens property (same tab)");
    if ((await browser.pages()).length > 2) fail("card opened a new tab");
    await page.waitForSelector("[data-price-box]");
    await page.screenshot({ path: `${SHOTS}/property-1440.png` });
    await noSideScroll(page, "property 1440");
    await page.goBack({ waitUntil: "networkidle2" });
    await waitUrl(page, (u) => u.href === listUrl, "Back to the filtered catalog");
    await wait(600);
    const y1 = await page.evaluate(() => window.scrollY);
    if (Math.abs(y1 - y0) > 300) fail(`Back restored scroll ${y1}, was ${y0}`);
    ok(`Back returns to ${new URL(listUrl).search} at scroll ${y1} (was ${y0})`);

    // "← Каталог" link on the property page also returns to the same filters
    await Promise.all([page.waitForNavigation({ waitUntil: "networkidle2" }).catch(() => {}), (await page.$$("[data-card-link]"))[2].click()]);
    await page.waitForSelector("[data-back-to-catalog]");
    await wait(300);
    await page.click("[data-back-to-catalog]");
    await waitUrl(page, (u) => u.href === listUrl, "← Каталог link");
    ok("“Каталог” link on a listing returns to the same filtered page");

    // City list shows only cities with listings for the chosen deal (counts > 0)
    await page.goto(base + "/?sellOrRent=Rent", { waitUntil: "networkidle2" });
    const cityBtn = await page.evaluateHandle(() => [...document.querySelectorAll("main [aria-haspopup]")].find((b) => b.closest("div")?.parentElement?.textContent?.includes("Город")));
    await cityBtn.click();
    await wait(300);
    const zero = await page.evaluate(() => [...document.querySelectorAll("[role=listbox] [role=option]")].map((o) => o.textContent.trim()).filter((t) => /\D0$/.test(t)));
    if (zero.length) fail("city list shows cities with 0 listings: " + zero.join(", "));
    await page.keyboard.press("Escape");
    ok("city list: only cities with listings for the chosen filters");

    // Language switch keeps path + query
    await page.goto(base + "/?sellOrRent=Rent&city=Durres", { waitUntil: "networkidle2" });
    await page.evaluate(() => document.querySelector('header a[hreflang="en"]').click());
    await waitUrl(page, (u) => u.pathname === "/en" && u.searchParams.get("sellOrRent") === "Rent" && u.searchParams.get("city") === "Durres", "language switch");
    await page.waitForFunction(() => document.documentElement.lang === "en" && /found/.test(document.querySelector("[data-results-count]")?.textContent || ""));
    await page.evaluate(() => document.querySelector('header a[hreflang="ru"]').click());
    await waitUrl(page, (u) => u.pathname === "/" && u.searchParams.get("city") === "Durres", "language switch back");
    await page.waitForFunction(() => document.documentElement.lang === "ru");
    ok("RU/EN switch keeps the page and its filters, and the page language follows");

    // Property gallery opens the viewer
    await page.goto(`${base}/property/${propId}`, { waitUntil: "networkidle2" });
    await page.click("[data-gallery-main]");
    await page.waitForSelector("[data-lightbox]");
    await page.keyboard.press("Escape");
    await wait(300);
    if (await page.$("[data-lightbox]")) fail("property viewer did not close");
    ok("property gallery opens and closes the viewer");

    for (const p of ["/contact", "/privacy", "/en"]) {
      await page.goto(base + p, { waitUntil: "networkidle2" });
      await noSideScroll(page, p + " 1440");
    }
    await page.close();

    /* ------------------------------ Phone 375 ------------------------------ */
    const m = await browser.newPage();
    await blockAnalytics(m);
    await m.emulate({
      viewport: { width: 375, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
      userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    });
    await m.setExtraHTTPHeaders({ "accept-language": "ru-RU,ru;q=0.9" });
    await m.deleteCookie({ name: "NEXT_LOCALE", url: base });
    await m.goto(base + "/", { waitUntil: "networkidle2" });
    await wait(300);
    await m.screenshot({ path: `${SHOTS}/home-375.png` });
    await noSideScroll(m, "home 375");

    // Swipe the first card photo
    const g = await m.$("[data-card] [data-card-gallery]");
    await g.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await wait(300);
    const gb = await g.boundingBox();
    const cdp = await m.createCDPSession();
    const y = gb.y + gb.height / 2;
    const tp = (x) => [{ x, y, id: 1 }];
    const x0 = gb.x + gb.width * 0.62; // middle of the photo, under the card's link overlay, away from the arrows
    const hitLink = await m.evaluate((x, y) => Boolean(document.elementFromPoint(x, y)?.closest("a")), x0, y);
    if (!hitLink) fail("swipe test should start on the card link overlay (middle of the photo)");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(x0) });
    for (let k = 1; k <= 8; k++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp(x0 - k * 20) });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await wait(500);
    const t = await m.$eval("[data-card] [data-card-gallery] > div", (el) => el.style.transform);
    if (!/-100%/.test(t)) fail("swipe did not change the card photo: " + t);
    if (new URL(m.url()).pathname !== "/") fail("swipe opened the listing");
    ok("phone: card photos swipe from the middle of the photo without opening the listing");

    // A card further down (hydrated lazily): the swipe itself is the first touch it gets
    {
      const far = (await m.$$("[data-card] [data-card-gallery]"))[7];
      await far.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await wait(250);
      const fb = await far.boundingBox();
      const fy = fb.y + fb.height / 2, fx = fb.x + fb.width * 0.62;
      const ft = (x) => [{ x, y: fy, id: 2 }];
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: ft(fx) });
      for (let k = 1; k <= 8; k++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: ft(fx - k * 20) });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await wait(500);
      const ftr = await far.evaluate((el) => el.querySelector(":scope > div").style.transform);
      if (!/-100%/.test(ftr)) fail("swipe on a card further down did not turn the photo: " + ftr);
      if (new URL(m.url()).pathname !== "/") fail("swipe on a card further down opened the listing");
      ok("phone: swipe works on a card further down as its first touch");
    }

    // Phone: price chips are on the screen (no sheet); one tap filters, a second tap clears
    {
      await m.goto(base + "/?sellOrRent=Sell", { waitUntil: "networkidle2" });
      await wait(300);
      const chips = await m.$$("[data-price-chips] button");
      if (chips.length < 4) fail("phone: price chips missing on the catalog screen");
      const vis = await chips[1].evaluate((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.top > 0 && r.top < innerHeight * 1.2; });
      if (!vis) fail("phone: price chips not visible near the top of the catalog");
      await chips[1].tap();
      await m.waitForFunction(() => new URL(location.href).searchParams.has("maxPrice"), { timeout: 8000 });
      await wait(400);
      const prices = await m.$$eval("[data-card] [data-card-price]", (els) => els.map((e) => Number(e.textContent.replace(/[^0-9]/g, ""))));
      const u = new URL(m.url());
      const lo = Number(u.searchParams.get("minPrice") || 0), hi = Number(u.searchParams.get("maxPrice"));
      if (!prices.length || prices.some((p) => p < lo || p > hi)) fail("phone: price chip results out of range " + lo + "-" + hi + ": " + prices.slice(0, 6).join(","));
      await (await m.$$("[data-price-chips] button"))[1].tap();
      await m.waitForFunction(() => !new URL(location.href).searchParams.has("maxPrice"), { timeout: 8000 });
      ok("phone: price chips on screen filter in one tap (" + lo + "-" + hi + ", " + prices.length + " cards) and clear on a second tap");
    }

    // Small cards: heart, expand and arrows are all there and never overlap each other
    await m.goto(base + "/?view=small", { waitUntil: "networkidle2" });
    await wait(400);
    const clash = await m.$eval("[data-card]", (c) => {
      const box = (sel) => { const e = c.querySelector(sel); if (!e || getComputedStyle(e).display === "none") return null; const r = e.getBoundingClientRect(); return { sel, l: r.left, r: r.right, t: r.top, b: r.bottom }; };
      const items = ["[data-favorite]", "[data-card-expand]", "[data-card-next]", "[data-card-prev]"].map(box);
      const missing = ["[data-favorite]", "[data-card-expand]", "[data-card-next]"].filter((sel, i) => !items[i]);
      const hit = [];
      const xs = items.filter(Boolean);
      for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) {
        const p = xs[i], q = xs[j];
        if (p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b) hit.push(p.sel + " x " + q.sel);
      }
      return { missing, hit };
    });
    if (clash.missing.length) fail("small card misses photo controls: " + clash.missing.join(", "));
    if (clash.hit.length) fail("small card photo controls overlap: " + clash.hit.join("; "));
    ok("phone small cards: heart, expand and arrows present, none overlapping");

    // Favourites: the heart saves the listing (localStorage), the header counts it, /favorites lists it
    await m.evaluate(() => localStorage.removeItem("cactus-favorites"));
    await m.reload({ waitUntil: "networkidle2" });
    const favId = await m.$eval("[data-card] [data-favorite]", (el) => el.getAttribute("data-favorite"));
    await m.$eval("[data-card] [data-favorite]", (el) => el.click());
    await wait(200);
    const favState = await m.evaluate(() => ({ stored: JSON.parse(localStorage.getItem("cactus-favorites") || "[]"), pressed: document.querySelector("[data-card] [data-favorite]").getAttribute("aria-pressed"), url: location.pathname, badge: document.querySelector("[data-header-favorites]")?.textContent.trim() }));
    if (!favState.stored.includes(favId) || favState.pressed !== "true") fail("heart did not save the listing: " + JSON.stringify(favState));
    if (favState.url !== "/") fail("heart tap opened the listing");
    if (favState.badge !== "1") fail("header heart does not count the saved listing: " + favState.badge);
    await m.goto(base + "/favorites", { waitUntil: "networkidle2" });
    await m.waitForSelector("[data-card]", { timeout: 15000 });
    const favCards = await m.$$eval("[data-card] [data-favorite]", (els) => els.map((e) => e.getAttribute("data-favorite")));
    if (favCards.length !== 1 || favCards[0] !== favId) fail("/favorites does not list exactly the saved listing: " + favCards.join(","));
    await m.$eval("[data-card] [data-favorite]", (el) => el.click());
    await m.waitForSelector("[data-favorites-empty]", { timeout: 5000 });
    ok("favourites: heart saves to localStorage, header counts it, /favorites lists and removes it");

    // Card "Связаться" opens the request form without leaving the catalog
    await m.goto(base + "/", { waitUntil: "networkidle2" });
    await m.$eval("[data-card] [data-card-contact]", (el) => el.click());
    await m.waitForSelector("[data-modal-open] form", { timeout: 5000 });
    if (new URL(m.url()).pathname !== "/") fail("card contact button left the catalog");
    await m.keyboard.press("Escape");
    await wait(200);
    ok("card contact button opens the request form in place");

    // Viewer "Оставить заявку": the form opens over the photos, Esc closes only the form, the photos stay
    await m.$eval("[data-card] [data-card-expand]", (el) => el.click());
    await m.waitForSelector("[data-lightbox] [data-lightbox-request]", { timeout: 8000 });
    await m.$eval("[data-lightbox] [data-lightbox-request]", (el) => el.click());
    await m.waitForSelector("[data-modal-open] form", { timeout: 5000 });
    // wait for the phone sheet to finish sliding up before probing what is on top
    await m.waitForFunction(() => { const d = document.querySelector("[data-modal-open] [role=dialog]"); return d && getComputedStyle(d).transform === "none" && d.getBoundingClientRect().bottom <= innerHeight + 1; }, { timeout: 5000 });
    await wait(150);
    const onTop = await m.evaluate(() => { const r = document.querySelector("[data-modal-open] [role=dialog]").getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + 20); return Boolean(el?.closest("[data-modal-open]")); });
    if (!onTop) fail("request form opened under the photo viewer");
    await m.keyboard.press("Escape");
    await wait(250);
    const layers = await m.evaluate(() => ({ modal: !!document.querySelector("[data-modal-open]"), viewer: !!document.querySelector("[data-lightbox]") }));
    if (layers.modal || !layers.viewer) fail("Esc in the form should close the form only: " + JSON.stringify(layers));
    await m.keyboard.press("Escape");
    await wait(250);
    ok("viewer: request form opens on top of the photos, closing it keeps the photos open");

    await m.goto(base + "/", { waitUntil: "networkidle2" });
    await wait(300);

    // No hover on a phone: the photo arrows are always visible, and a tap on one turns the photo
    const arrow = await m.$eval("[data-card] [data-card-next]", (el) => {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      return { display: cs.display, opacity: +cs.opacity, w: r.width };
    });
    if (arrow.display === "none" || arrow.opacity < 0.9 || arrow.w < 24) fail("phone: photo arrows not visible without hover: " + JSON.stringify(arrow));
    const before = await m.$eval("[data-card] [data-card-gallery] > div", (el) => el.style.transform);
    await m.tap("[data-card] [data-card-next]");
    await wait(500);
    const after = await m.$eval("[data-card] [data-card-gallery] > div", (el) => el.style.transform);
    if (after === before) fail("phone: tapping the arrow did not turn the photo: " + after);
    if (new URL(m.url()).pathname !== "/") fail("phone: tapping the arrow opened the listing");
    ok("phone: photo arrows always visible; a tap turns the photo, not open the listing");

    // Tap expand -> viewer; phone Back closes it and stays on the catalog
    await m.tap("[data-card] [data-card-expand]");
    await m.waitForSelector("[data-lightbox]");
    await m.screenshot({ path: `${SHOTS}/lightbox-375.png` });
    await m.evaluate(() => history.back());
    await wait(600);
    if (await m.$("[data-lightbox]")) fail("phone Back did not close the viewer");
    if (new URL(m.url()).pathname !== "/") fail("phone Back left the catalog: " + m.url());
    ok("phone: expand opens the viewer, Back closes it and stays on the catalog");

    // Filter sheet with live count
    // bring the button out from under the sticky header first, as a person would
    await m.$eval("[data-open-filters]", (el) => el.scrollIntoView({ block: "center" }));
    await m.tap("[data-open-filters]");
    await until(m, "[data-apply-filters]");
    await m.evaluate(() => [...document.querySelectorAll('[role="dialog"] .chip')].find((b) => /^Аренда/.test(b.textContent.trim())).click());
    await m.evaluate(() => [...document.querySelectorAll('[role="dialog"] .chip')].find((b) => /^500 – 800/.test(b.textContent.trim())).click());
    await wait(200);
    await m.screenshot({ path: `${SHOTS}/filters-375.png` });
    const label = await m.$eval("[data-apply-filters]", (b) => b.textContent);
    const promised = Number((label.match(/\d+/) || [])[0]);
    const sheetFits = await m.$eval("[data-apply-filters]", (b) => b.scrollWidth <= b.clientWidth + 1);
    if (!sheetFits) fail("apply button text is cut: " + label);
    await m.tap("[data-apply-filters]");
    await waitUrl(m, (u) => u.searchParams.get("sellOrRent") === "Rent" && u.searchParams.get("minPrice") === "500" && u.searchParams.get("maxPrice") === "800", "sheet apply");
    await settled(m);
    const got = await count(m);
    if (got !== promised) fail(`sheet promised ${promised}, page shows ${got}`);
    ok(`phone: filter sheet shows a live count (${promised}) and the page matches it`);

    // Property page on the phone: sticky bar, no sideways scroll
    await m.goto(`${base}/property/${propId}`, { waitUntil: "networkidle2" });
    await m.evaluate(() => window.scrollTo(0, 1200));
    await wait(300);
    const bar = await m.$eval("[data-sticky-bar]", (el) => getComputedStyle(el).position === "fixed" && el.getBoundingClientRect().bottom <= window.innerHeight + 1);
    if (!bar) fail("phone sticky bar missing");
    await m.screenshot({ path: `${SHOTS}/property-375.png` });
    ok("phone: listing has the sticky price bar");

    for (const w of [360, 375, 412]) {
      await m.setViewport({ width: w, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      for (const p of ["/", `/property/${propId}`, "/contact", "/privacy", "/en", "/?isGrid=false"]) {
        await m.goto(base + p, { waitUntil: "networkidle2" });
        await noSideScroll(m, `${p} at ${w}px`);
      }
    }
    ok("no sideways scroll at 360/375/412/1440 on home, listing, contact, privacy, list view");
  } finally {
    await browser.close();
  }
  console.log(`${log.length} UI checks passed; screenshots in ${SHOTS}`);
  console.log("UI_OK");
});
