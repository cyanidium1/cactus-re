// Everywhere there is a contact button there is WhatsApp and Telegram next to it, the links carry the listing,
// the form's quick questions go into the message and the chat links, and every one of these clicks
// is handed to Google Analytics and Yandex Metrika (their hosts are blocked here: only the queues are read).
import puppeteer from "puppeteer-core";
import { mkdtempSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { withServer, fail, LIVE, LIVE_FLAGS } from "./serve.mjs";
import { groq } from "./sanity.mjs";

const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const SHOTS = ".unlazy/cactus/shots";
mkdirSync(SHOTS, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (m) => console.log("ok " + m);
const id = await groq(`*[_type=="property" && count(allPhotos) > 3 && defined(price)] | order(_createdAt desc)[0]._id`);

/** what reached the two counters' queues for an event */
const sent = (p, name) =>
  p.evaluate((n) => ({
    ga: (window.dataLayer || []).map((a) => [...a]).filter((a) => a[0] === "event" && a[1] === n).map((a) => a[2]),
    ym: (window.ym?.a || []).filter((a) => a[1] === "reachGoal" && a[2] === n).map((a) => a[3]),
  }), name);
async function expectSent(p, name, want, label) {
  for (let i = 0; i < 30; i++) {
    const s = await sent(p, name);
    const hit = (l) => l.some((e) => Object.entries(want).every(([k, v]) => e?.[k] === v));
    if (hit(s.ga) && hit(s.ym)) return ok(`analytics: ${label} -> ${name} ${JSON.stringify(want)}`);
    await wait(100);
  }
  fail(`analytics: ${label}: ${name} ${JSON.stringify(want)} not sent; got ${JSON.stringify(await sent(p, name))}`);
}
/** WhatsApp + Telegram inside `scope`, visible, >= min px, on top; returns their decoded addresses */
async function pair(p, scope, label, min = 32) {
  await p.waitForSelector(`${scope} [data-messenger=whatsapp]`, { timeout: 10000 }).catch(() => fail(`${label}: no messengers`));
  await wait(350);
  const r = await p.evaluate((s) => ["whatsapp", "telegram"].map((k) => {
    const el = [...document.querySelectorAll(`${s} [data-messenger=${k}]`)].find((e) => e.offsetParent !== null || e.getClientRects().length);
    if (!el) return null;
    el.scrollIntoView({ block: "center" });
    const b = el.getBoundingClientRect();
    const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return { href: el.href, w: b.width, h: b.height, hit: el.contains(top), blank: el.target === "_blank" };
  }), scope);
  for (const [i, x] of r.entries()) {
    const n = ["WhatsApp", "Telegram"][i];
    if (!x) fail(`${label}: ${n} is not visible`);
    if (Math.min(x.w, x.h) < min) fail(`${label}: ${n} is ${x.w}x${x.h}, under ${min}px`);
    if (!x.hit) fail(`${label}: ${n} is covered by something`);
    if (!x.blank) fail(`${label}: ${n} would leave the site`);
  }
  if (!r[0].href.startsWith("https://api.whatsapp.com/send?phone=355685577016")) fail(`${label}: WhatsApp ${r[0].href}`);
  if (!r[1].href.startsWith("https://t.me/CACTUS_Real_Estate")) fail(`${label}: Telegram ${r[1].href}`);
  return r.map((x) => decodeURIComponent(x.href));
}
/** click without opening the chat: the page's own listeners still run */
const click = (p, sel) => p.evaluate((s) => {
  const el = [...document.querySelectorAll(s)].find((e) => e.getClientRects().length);
  el.addEventListener("click", (e) => e.preventDefault(), { once: true });
  el.click();
}, sel);

await withServer(async (base) => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", "--lang=ru-RU", ...LIVE_FLAGS], userDataDir: mkdtempSync(path.join(os.tmpdir(), "cactus-contacts-")) });
  try {
    const open = async (url, w, h, phone) => {
      const p = await (await browser.createBrowserContext()).newPage(); // fresh cookies: the language is remembered
      const cdp = await p.createCDPSession();
      await cdp.send("Network.enable");
      await cdp.send("Network.setBlockedURLs", { urls: ["*mc.yandex.*", "*googletagmanager.com*", "*google-analytics.com*"] });
      await p.setViewport({ width: w, height: h, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1 });
      await p.setExtraHTTPHeaders({ "accept-language": "ru-RU,ru;q=0.9" });
      await p.goto(base + url, { waitUntil: "load" });
      if (new URL(p.url()).pathname !== url) fail(`${url} opened ${p.url()}`);
      await wait(1200);
      return p;
    };
    const hasListing = (hrefs, path, label) => hrefs.forEach((h) => { if (!h.includes(path)) fail(`${label}: link without the listing: ${h}`); });

    for (const [locale, pre] of [["ru", ""], ["en", "/en"]]) {
      const phone = locale === "ru";
      const p = phone ? await open("/", 375, 812, true) : await open("/en", 1440, 900, false);
      // cards
      const cardId = await p.$eval("[data-card]", (el) => el.dataset.cardId);
      const card = `[data-card-id="${cardId}"]`;
      hasListing(await pair(p, card, `${locale} card`), `${pre}/property/${cardId}`, `${locale} card`);
      await p.screenshot({ path: `${SHOTS}/contacts-card-${locale}.png` });
      // the first action both starts the counters and is itself counted
      await click(p, `${card} [data-messenger=whatsapp]`);
      if (phone) await p.evaluate(() => window.dispatchEvent(new Event("scroll")));
      else await p.mouse.move(400, 400);
      await expectSent(p, "whatsapp_click", { place: "card", listing: cardId }, `${locale} card WhatsApp`);
      // the form opened from the card
      await click(p, `${card} [data-card-contact]`);
      const form = "[role=dialog] form";
      hasListing(await pair(p, form, `${locale} form`, 40), `${pre}/property/${cardId}`, `${locale} form`);
      await expectSent(p, "request_open", { place: "card", listing: cardId }, `${locale} card request`);
      const chips = await p.$$eval(`${form} [data-quick-questions] button`, (l) => l.map((b) => b.textContent.trim()));
      if (chips.length !== 5) fail(`${locale} form: ${chips.length} quick questions`);
      if (locale === "en" && /[а-яё]/i.test(chips.join())) fail(`en form: Russian question: ${chips}`);
      const area = `${form} textarea`;
      const tap = (i) => p.$$eval(`${form} [data-quick-questions] button`, (l, n) => l[n].click(), i);
      const value = () => p.$eval(area, (e) => e.value);
      await p.type(area, "Test");
      await tap(0); await wait(80); await tap(2); await wait(80);
      if ((await value()) !== `Test\n${chips[0]}\n${chips[2]}`) fail(`${locale} form: message is ${JSON.stringify(await value())}`);
      await tap(0); await wait(80);
      if ((await value()) !== `Test\n${chips[2]}`) fail(`${locale} form: second tap: ${JSON.stringify(await value())}`);
      const pressed = await p.$$eval(`${form} [data-quick-questions] button`, (l) => l.map((b) => b.getAttribute("aria-pressed")).join());
      if (pressed !== "false,false,true,false,false") fail(`${locale} form: pressed ${pressed}`);
      hasListing(await pair(p, form, `${locale} form`, 40), chips[2], `${locale} form question in chat link`);
      await p.$eval("[role=dialog] form", (f) => f.scrollIntoView({ block: "start" }));
      await p.screenshot({ path: `${SHOTS}/contacts-form-${locale}.png` });
      await expectSent(p, "quick_question", { question: "documents", listing: cardId }, `${locale} question`);
      await click(p, `${form} [data-messenger=telegram]`);
      await expectSent(p, "telegram_click", { place: "form", listing: cardId }, `${locale} form Telegram`);
      if (!LIVE) {
        // sent for real through the page, to the dry-run API
        await p.type(`${form} input[name=phone]`, "+355000000000");
        const [res] = await Promise.all([p.waitForResponse((r) => r.url().includes("/api/lead")), p.$eval(`${form} button[type=submit]`, (b) => b.click())]);
        const j = await res.json();
        if (!j.dryRun || !j.text.includes(chips[2]) || !j.text.includes(`${pre}/property/${cardId}`)) fail(`${locale} lead text: ${JSON.stringify(j)}`);
        await expectSent(p, "lead_sent", { place: "property", listing: cardId }, `${locale} lead`);
      }
      await p.close();
    }

    // listing page: phone bar, desktop card, contact modal, photo viewer
    const m = await open(`/property/${id}`, 360, 780, true);
    hasListing(await pair(m, "[data-sticky-bar]", "phone bar", 44), `/property/${id}`, "phone bar");
    await click(m, "[data-sticky-bar] [data-messenger=telegram]");
    await m.evaluate(() => window.dispatchEvent(new Event("scroll")));
    await expectSent(m, "telegram_click", { place: "listing_bar", listing: id }, "phone bar Telegram");
    await click(m, "footer a[href^='tel:']");
    await expectSent(m, "phone_click", { place: "footer", listing: id }, "footer phone");
    await m.close();

    const d = await open(`/property/${id}`, 1440, 900, false);
    await d.mouse.move(300, 300);
    hasListing(await pair(d, "[data-aside-price]", "desktop price card", 40), `/property/${id}`, "desktop price card");
    await d.evaluate(() => window.scrollTo(0, 0));
    await wait(300);
    await d.screenshot({ path: `${SHOTS}/contacts-listing.png` });
    await d.$$eval("[data-aside-price] button", (l) => l.find((b) => /Связаться/.test(b.textContent)).click());
    hasListing(await pair(d, "[role=dialog] [data-place=contacts]", "contact modal", 40), `/property/${id}`, "contact modal");
    await expectSent(d, "contact_open", { place: "listing", listing: id }, "contact modal");
    await d.screenshot({ path: `${SHOTS}/contacts-modal.png` });
    await click(d, "[role=dialog] [data-messenger=whatsapp]");
    await expectSent(d, "whatsapp_click", { place: "contacts", listing: id }, "contact modal WhatsApp");
    await d.keyboard.press("Escape");
    await wait(400);
    await d.$eval("[data-gallery] button, [data-gallery-open]", (b) => b.click()).catch(() => {});
    if (!(await d.$("[data-lightbox]"))) await d.evaluate(() => { [...document.querySelectorAll("article button")].find((b) => b.querySelector("img"))?.click(); });
    hasListing(await pair(d, "[data-lightbox]", "photo viewer", 40), `/property/${id}`, "photo viewer");
    await d.screenshot({ path: `${SHOTS}/contacts-viewer.png` });
    await d.close();

    const c = await open("/contact", 375, 812, true);
    await pair(c, "main form", "contact page", 40);
    const n = await c.$$eval("main [data-quick-questions] button", (l) => l.length);
    if (n !== 3) fail(`contact page: ${n} quick questions`);
    const side = await c.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (side > 0) fail(`contact page scrolls sideways by ${side}px`);
    await c.screenshot({ path: `${SHOTS}/contacts-page.png` });
    ok("contact page: messengers and 3 general questions");
  } finally {
    await browser.close();
  }
  console.log("CONTACTS_OK");
});
