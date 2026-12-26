// Link previews (Telegram / WhatsApp / Facebook read Open Graph): every page type in both languages has
// og:title, og:description, og:url, og:site_name, twitter:card and an og:image at an absolute URL that
// answers 200 with image/jpeg or image/png and is at least 600 px wide. Property previews use that listing's
// own title, a description with its price, and its own drawn card (its photo + type, city, price: /og/property/...).
import { withServer, fail, get } from "./serve.mjs";
import { groq } from "./sanity.mjs";

const SITE = "https://www.cactus-realestate.com";
const p = await groq(`*[_type=="property" && count(allPhotos) > 0 && defined(price)] | order(_createdAt desc)[0]{_id, titleRussian, titleEnglish, price}`);
if (!p) fail("no listing with photos in Sanity");
// "90 000 €" on ru, "€90,000" on en (src/lib/format.ts formatPrice)
const priceText = (locale) => locale === "en" ? `€${Math.round(p.price).toLocaleString("en-US")}` : `${Math.round(p.price).toLocaleString("ru-RU")}\u00a0€`;
const tidy = (t) => t.replace(/(\d)\s*(?:м\.?\s?кв|кв\.?\s?м)\.?(?![а-яёa-z])/gi, "$1 м²").replace(/(\d)\s*(?:sq\.?\s?m|m\.?\s?sq|sqm)\.?(?![a-zа-яё])/gi, "$1 m²");

const meta = (html, key) => {
  const re = new RegExp(`<meta[^>]+(?:property|name)="${key.replace(/:/g, ":")}"[^>]*content="([^"]*)"`, "i");
  const m = re.exec(html);
  return m ? m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'") : null;
};

await withServer(async (base) => {
  const pages = [
    ["/", "ru"],
    ["/en", "en"],
    ["/contact", "ru"],
    ["/en/privacy", "en"],
    [`/property/${p._id}`, "ru", p.titleRussian],
    [`/en/property/${p._id}`, "en", p.titleEnglish || p.titleRussian],
  ];
  const lines = [];
  for (const [path, locale, wantTitle] of pages) {
    const res = await get(base + path);
    if (res.status !== 200) fail(`${path}: HTTP ${res.status}`);
    const html = await res.text();
    const m = Object.fromEntries(["og:title", "og:description", "og:url", "og:site_name", "og:image", "og:locale", "twitter:card"].map((k) => [k, meta(html, k)]));
    for (const [k, v] of Object.entries(m)) if (!v || !v.trim()) fail(`${path}: ${k} missing`);
    if (m["og:url"] !== SITE + (path === "/" ? "" : path)) fail(`${path}: og:url is ${m["og:url"]}`);
    if (m["og:locale"] !== (locale === "ru" ? "ru_RU" : "en_US")) fail(`${path}: og:locale ${m["og:locale"]}`);
    if (m["twitter:card"] !== "summary_large_image") fail(`${path}: twitter:card ${m["twitter:card"]}`);
    if (!/^https:\/\//.test(m["og:image"])) fail(`${path}: og:image not absolute: ${m["og:image"]}`);
    if (wantTitle && m["og:title"].trim() !== tidy(wantTitle.trim())) fail(`${path}: og:title "${m["og:title"]}" is not the listing title "${wantTitle}"`);
    if (wantTitle && !m["og:description"].includes(priceText(locale))) fail(`${path}: og:description has no price ${priceText(locale)}: ${m["og:description"]}`);
    const wantImg = wantTitle ? `${SITE}/og/property/${locale}/${p._id}.jpg?v=` : `${SITE}/og/site/${locale}.jpg?v=`;
    if (!m["og:image"].startsWith(wantImg)) fail(`${path}: og:image is ${m["og:image"]}, expected ${wantImg}…`);
    if (locale === "en" && /[А-Яа-яЁё]/.test(m["og:title"] + m["og:description"]) && !wantTitle) fail(`${path}: Cyrillic in English preview`);
    // The image must load as JPEG/PNG. Site files are not deployed yet, so fetch those from the local build.
    const imgUrl = m["og:image"].startsWith(SITE) ? base + m["og:image"].slice(SITE.length) : m["og:image"];
    const img = await fetch(imgUrl, { headers: { "user-agent": "TelegramBot (like TwitterBot)" } });
    const type = img.headers.get("content-type") || "";
    if (img.status !== 200 || !/^image\/(jpeg|png)/.test(type)) fail(`${path}: og:image ${imgUrl} -> ${img.status} ${type}`);
    const buf = Buffer.from(await img.arrayBuffer());
    // JPEG width from the SOF marker / PNG width from IHDR
    let width = 0;
    if (type.includes("png")) width = buf.readUInt32BE(16);
    else for (let i = 2; i < buf.length - 9; ) {
      if (buf[i] !== 0xff) { i++; continue; }
      const mk = buf[i + 1];
      if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) { width = buf.readUInt16BE(i + 7); break; }
      i += 2 + buf.readUInt16BE(i + 2);
    }
    // WhatsApp drops pictures over ~300-600 KB
    if (buf.length > 400_000) fail(`${path}: og:image is ${Math.round(buf.length / 1024)} KB`);
    if (width !== 1200) fail(`${path}: og:image is ${width}px wide, not 1200`);
    if (width < 600) fail(`${path}: og:image only ${width}px wide`);
    lines.push(`ok ${path}: "${m["og:title"].slice(0, 50)}" | ${m["og:description"].slice(0, 60)}… | image ${type} ${width}px ${Math.round(buf.length / 1024)} KB`);
  }
  for (const bad of ["/og/property/ru/does-not-exist.jpg", "/og/property/de/x.jpg", "/og/site/fr.jpg"]) {
    const r = await get(base + bad);
    if (r.status !== 404) fail(`${bad}: HTTP ${r.status}, expected 404`);
  }
  console.log(lines.join("\n"));
  console.log("SHARE_PREVIEW_OK");
});
