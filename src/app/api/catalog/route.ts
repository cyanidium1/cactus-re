import { NextResponse, type NextRequest } from "next/server";
import { getCatalogIndex, getCardsByIds } from "@/lib/sanity/queries";
import { parseFilters, runCatalog } from "@/lib/catalog/filters";
import { toCard, type Locale } from "@/lib/catalog/view";
import { getLabels } from "@/lib/catalog/labels";

/**
 * One batch of catalog cards for the feed's "Show more": the same filters,
 * sort and page size as the catalog URL, plus `locale`. Data comes from the
 * same cached Sanity reads as the page, so a batch costs no extra CMS query.
 */
export async function GET(req: NextRequest) {
  const params: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => (params[k] = v));
  const locale: Locale = params.locale === "en" ? "en" : "ru";
  const filters = parseFilters(params);
  const [index, labels] = await Promise.all([getCatalogIndex(), getLabels(locale)]);
  const { total, totalPages, pageIds } = runCatalog(index, filters);
  // runCatalog clamps a page past the end to the last page: a feed asking past it gets nothing
  const ids = filters.page > totalPages ? [] : pageIds;
  const cards = ids.length ? (await getCardsByIds(ids)).map((p) => toCard(p, locale, labels)) : [];
  return NextResponse.json({ cards, page: filters.page, totalPages, total }, { headers: { "Cache-Control": "no-store" } });
}
