import { withServer, fail, get } from "./serve.mjs";
import { groq } from "./sanity.mjs";

await withServer(async (base) => {
  const ids = await groq(`*[_type=="property"] | order(_createdAt desc)[0...3]._id`);
  const checks = [];
  const expect = async (path, status, test, headers) => {
    const res = await get(base + path, headers ? { headers } : {});
    const body = status === 200 ? await res.text() : "";
    const okStatus = Array.isArray(status) ? status.includes(res.status) : res.status === status;
    const loc = res.headers.get("location") || "";
    const extra = test ? test({ body, loc, res }) : true;
    checks.push(`${okStatus && extra ? "ok  " : "BAD "} ${res.status} ${path}${loc ? " -> " + loc : ""}`);
    if (!okStatus || !extra) fail(`${path}: status ${res.status}${loc ? " location " + loc : ""}`);
    return body;
  };

  await expect("/", 200, ({ body }) => /<html lang="ru"/.test(body) && /data-results-count/.test(body));
  await expect("/en", 200, ({ body }) => /<html lang="en"/.test(body));
  await expect("/ru", [307, 308], ({ loc }) => /^(\/|http:\/\/localhost:\d+\/)$/.test(loc));
  for (const id of ids) {
    await expect(`/property/${id}`, 200, ({ body }) => body.includes(id));
    await expect(`/en/property/${id}`, 200, ({ body }) => /<html lang="en"/.test(body));
  }
  await expect("/property/not-a-real-id-123", 404);
  await expect("/en/property/drafts.x", 404);
  await expect("/some/unknown/page", 404);
  await expect("/contact", 200);
  await expect("/en/contact", 200);
  await expect("/privacy", 200);
  await expect("/en/privacy", 200, ({ body }) => /Privacy Policy/.test(body));
  await expect("/services", 308, ({ loc }) => /\/$/.test(loc) && !/services/.test(loc));
  await expect("/en/services", 308, ({ loc }) => /\/en$/.test(loc));

  // Old Russian filter values + the old slider's 1 500 000 "no limit" bound
  const n = (await groq(`count(*[_type=="property" && sellOrRent->value=="Sell" && cityName->name=="Durres" && typeOfProperty->value=="Apartment"])`));
  await expect(
    "/?" + new URLSearchParams({ sellOrRent: "Покупка", city: "Durres", propertyType: "Апартаменты", minPrice: "0", maxPrice: "1500000", itemsPerPage: "12", isGrid: "true" }),
    200,
    ({ body }) => body.includes(`Найдено ${n} `) || body.includes(`Найдено ${n}<`),
  );
  await expect("/en?" + new URLSearchParams({ sellOrRent: "Rent", city: "Durres" }), 200, ({ body }) => /\d+ propert(y|ies) found/.test(body));
  await expect("/api/xml-data", 200);
  await expect("/robots.txt", 200, ({ body }) => /Sitemap: https:\/\/www\.cactus-realestate\.com\/sitemap\.xml/.test(body));
  await expect("/sitemap.xml", 200, ({ body }) => body.includes(`/property/${ids[0]}`));

  console.log(checks.join("\n"));
  console.log(`legacy Russian filter URL shows ${n} listings`);
  console.log("LEGACY_URLS_OK");
});
