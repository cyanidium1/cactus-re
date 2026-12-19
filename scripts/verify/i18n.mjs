import { readFileSync } from "node:fs";
import { withServer, fail, get, visibleText } from "./serve.mjs";
import { groq } from "./sanity.mjs";

const ru = JSON.parse(readFileSync("messages/ru.json", "utf8"));
const en = JSON.parse(readFileSync("messages/en.json", "utf8"));
const leaves = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? leaves(v, p + k + ".") : [[p + k, String(v)]]));
const ruL = new Map(leaves(ru));
const enL = new Map(leaves(en));
if ([...ruL.keys()].sort().join() !== [...enL.keys()].sort().join()) fail("ru.json and en.json key sets differ");

const plain = (s) => !/[{}#]/.test(s) && s.length >= 4;
// UI strings that exist only in one language (not shared like "Email", "Cactus Real Estate")
const ruOnly = [...ruL].filter(([k, v]) => plain(v) && v !== enL.get(k) && !k.startsWith("privacy.") && !k.startsWith("cities.")).map(([, v]) => v);
const enOnly = [...enL].filter(([k, v]) => plain(v) && v !== ruL.get(k) && !k.startsWith("privacy.") && !k.startsWith("cities.")).map(([, v]) => v);

// Listing data whose English fields are themselves Russian (content, not code): excluded and reported.
const rows = await groq(`*[_type=="property"]{_id, titleEnglish, titleRussian, roomsEnglish, stateEnglish}`);
const cyr = /[А-Яа-яЁё]/;
// same unit tidy as src/lib/format.ts tidyTitle: "54 м.кв." is shown as "54 м²"
const tidy = (t) => t.replace(/(\d)\s*(?:м\.?\s?кв|кв\.?\s?м)\.?(?![а-яёa-z])/gi, "$1 м²").replace(/(\d)\s*(?:sq\.?\s?m|m\.?\s?sq|sqm)\.?(?![a-zа-яё])/gi, "$1 m²");
const dataLeaks = new Set(rows.flatMap((r) => [r.titleEnglish, r.roomsEnglish, r.stateEnglish].filter((v) => v && cyr.test(v))));
const noEnglishTitle = rows.filter((r) => !(r.titleEnglish || "").trim()).map((r) => r._id);

await withServer(async (base) => {
  const report = [];
  const pages = ["", "/contact", "/privacy", `/property/${rows[0]._id}`, "?page=2", "?sellOrRent=Rent"];
  for (const p of pages) {
    const ruRes = await get(base + (p.startsWith("?") ? "/" + p : p || "/"));
    const enRes = await get(base + "/en" + p);
    const ruHtml = await ruRes.text();
    const enHtml = await enRes.text();
    if (!/<html lang="ru"/.test(ruHtml)) fail(`ru ${p}: html lang`);
    if (!/<html lang="en"/.test(enHtml)) fail(`en ${p}: html lang`);
    let ruT = visibleText(ruHtml);
    let enT = visibleText(enHtml);
    const enLeak = ruOnly.filter((s) => enT.includes(s));
    const ruLeak = enOnly.filter((s) => ruT.includes(s) && !/^(Cactus|Email|Telegram|WhatsApp)/.test(s));
    if (enLeak.length) fail(`en${p} shows Russian UI strings: ${enLeak.slice(0, 5).join(" | ")}`);
    if (ruLeak.length) fail(`ru${p || "/"} shows English UI strings: ${ruLeak.slice(0, 5).join(" | ")}`);
    for (const d of dataLeaks) enT = enT.split(d).join(" ").split(tidy(d)).join(" ");
    // Russian titles shown only where the listing has no English title at all (fallback)
    const cyrWords = (enT.match(/[А-Яа-яЁё][А-Яа-яЁё-]+/g) || []).filter((w) => !rows.some((r) => noEnglishTitle.includes(r._id) && (r.titleRussian || "").includes(w)));
    if (cyrWords.length) fail(`en${p} has Cyrillic text: ${[...new Set(cyrWords)].slice(0, 10).join(" ")}`);
    if (p === "" || p.startsWith("/property")) {
      if (!/hreflang="en"/i.test(ruHtml) || !/hreflang="ru"/i.test(ruHtml)) fail(`ru ${p}: hreflang alternates missing`);
    }
    report.push(`ok ${p || "/"} ru+en`);
  }
  // 404 pages: Next streams them as an app shell, the text comes in the RSC payload
  const nf = async (p) => (await get(base + p)).text();
  if (!(await nf("/not-a-page")).includes("Страница не найдена")) fail("ru 404 text");
  if (!(await nf("/en/not-a-page")).includes("Page not found")) fail("en 404 text");
  if ((await nf("/en/not-a-page")).includes("Страница не найдена")) fail("en 404 has Russian");
  report.push("ok 404 ru+en");

  // Listing title is the English one on /en
  const pr = rows.find((r) => (r.titleEnglish || "").trim() && !cyr.test(r.titleEnglish));
  const enProp = await (await get(`${base}/en/property/${pr._id}`)).text();
  if (!visibleText(enProp).includes(tidy(pr.titleEnglish.replace(/\s+/g, " ").trim()))) fail("en property page does not show titleEnglish");
  const ruProp = await (await get(`${base}/property/${pr._id}`)).text();
  if (pr.titleRussian && !visibleText(ruProp).includes(tidy(pr.titleRussian.replace(/\s+/g, " ").trim()))) fail("ru property page does not show titleRussian");

  console.log(report.join("\n"));
  console.log(`content note: ${dataLeaks.size} English fields in Sanity contain Cyrillic, ${noEnglishTitle.length} listings have no English title`);
  console.log("I18N_OK");
});
