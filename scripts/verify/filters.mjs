import { withServer, fail, get } from "./serve.mjs";
import { groq } from "./sanity.mjs";

// Independent model: everything comes straight from GROQ; rooms are classified here on their own.
const rows = await groq(`*[_type=="property"] | order(_createdAt desc){
  _id, _createdAt, price, "area": areaActual, "city": cityName->name, "type": typeOfProperty->value, "deal": sellOrRent->value, roomsEnglish
}`);
function roomsClass(s) {
  s = String(s || "").trim().toLowerCase();
  if (!s) return null;
  if (s.startsWith("studio") || s.startsWith("open") || s.startsWith("студ") || s.startsWith("свобод")) return "studio";
  const n = parseInt(s, 10);
  if (!(n >= 1)) return null;
  return n >= 4 ? "4" : String(n);
}

const cases = [
  { q: {} },
  { q: { sellOrRent: "Sell" }, f: (r) => r.deal === "Sell" },
  { q: { sellOrRent: "Rent", city: "Durres" }, f: (r) => r.deal === "Rent" && r.city === "Durres" },
  { q: { propertyType: "Villa" }, f: (r) => r.type === "Villa" },
  { q: { minPrice: "50000", maxPrice: "100000" }, f: (r) => typeof r.price === "number" && r.price >= 50000 && r.price <= 100000 },
  { q: { minArea: "80", maxArea: "120" }, f: (r) => typeof r.area === "number" && r.area >= 80 && r.area <= 120 },
  { q: { rooms: "2,3" }, f: (r) => ["2", "3"].includes(roomsClass(r.roomsEnglish)) },
  { q: { rooms: "studio", sellOrRent: "Sell" }, f: (r) => r.deal === "Sell" && roomsClass(r.roomsEnglish) === "studio" },
  { q: { sellOrRent: "Sell", city: "Vlore", maxPrice: "200000", minArea: "50" }, f: (r) => r.deal === "Sell" && r.city === "Vlore" && r.price != null && r.price <= 200000 && r.area != null && r.area >= 50 },
  { q: { sellOrRent: "Sell", minPrice: "1", sort: "price-asc" }, f: (r) => r.deal === "Sell" && r.price >= 1, sort: (a, b) => a.price - b.price || (a._createdAt < b._createdAt ? 1 : -1) },
  { q: { sellOrRent: "Rent", sort: "price-desc", minPrice: "1" }, f: (r) => r.deal === "Rent" && r.price >= 1, sort: (a, b) => b.price - a.price || (a._createdAt < b._createdAt ? 1 : -1) },
  { q: { minArea: "1", sort: "area-desc" }, f: (r) => r.area >= 1, sort: (a, b) => b.area - a.area || (a._createdAt < b._createdAt ? 1 : -1) },
];

const idsIn = (html) => [...html.matchAll(/data-card-link[^>]*href="\/(?:en\/)?property\/([^"]+)"|href="\/(?:en\/)?property\/([^"]+)"[^>]*data-card-link/g)].map((m) => m[1] || m[2]);

/** Runs independent cases a few at a time: same requests, less waiting. */
async function pool(items, size, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}

await withServer(async (base) => {
  const out = [];
  await pool(cases, 4, async (c) => {
    let expected = rows.filter(c.f || (() => true));
    if (c.sort) expected = [...expected].sort(c.sort);
    const want = expected.map((r) => r._id);
    const got = [];
    let shown = null;
    for (let page = 1; page < 100; page++) {
      const qs = new URLSearchParams({ ...c.q, itemsPerPage: "24", ...(page > 1 ? { page: String(page) } : {}) });
      const html = await (await get(`${base}/?${qs}`)).text();
      if (page === 1) shown = Number((/data-results-count[\s\S]*?Найдено (\d+)/.exec(html) || [])[1]);
      const ids = idsIn(html);
      got.push(...ids);
      if (ids.length < 24) break;
      if (got.length >= want.length) break;
    }
    const label = JSON.stringify(c.q);
    if (shown !== want.length) fail(`${label}: page says ${shown}, GROQ says ${want.length}`);
    if (got.join() !== want.join()) {
      const missing = want.filter((x) => !got.includes(x)).slice(0, 3);
      const extra = got.filter((x) => !want.includes(x)).slice(0, 3);
      fail(`${label}: listing mismatch (got ${got.length}, want ${want.length}; missing ${missing}; extra ${extra}; first order diff at ${got.findIndex((x, i) => x !== want[i])})`);
    }
    out.push(`ok ${String(want.length).padStart(3)}  ${label}`);
  });
  // The feed's "Show more" batches (/api/catalog) walk the same listings in the same order as the GROQ model
  await pool([cases[0], cases[2], cases[9], cases[11]], 4, async (c) => {
    let want = rows.filter(c.f || (() => true));
    if (c.sort) want = [...want].sort(c.sort);
    const got = [];
    for (let page = 1; page < 100; page++) {
      const r = await get(`${base}/api/catalog?${new URLSearchParams({ ...c.q, page: String(page), locale: "ru" })}`);
      const b = await r.json();
      got.push(...b.cards.map((x) => x.id));
      if (b.total !== want.length) fail(`feed ${JSON.stringify(c.q)}: total ${b.total}, GROQ says ${want.length}`);
      if (b.cards.length < 24) break;
    }
    if (got.join() !== want.map((r) => r._id).join()) fail(`feed ${JSON.stringify(c.q)}: batches give ${got.length} listings, GROQ ${want.length}, or the order differs`);
    out.push(`ok feed ${String(want.length).padStart(3)}  ${JSON.stringify(c.q)} via /api/catalog batches of 24`);
  });
  // Out-of-range page clamps to the last page instead of an empty list
  const html = await (await get(`${base}/?sellOrRent=Rent&page=999`)).text();
  if (!idsIn(html).length) fail("page=999 shows no listings");
  console.log(out.join("\n"));
  console.log("FILTERS_OK");
});
