import { NextResponse, type NextRequest } from "next/server";
import { getCardsByIds } from "@/lib/sanity/queries";
import { toCard, type Locale } from "@/lib/catalog/view";
import { getLabels } from "@/lib/catalog/labels";

/** Cards for a list of listing ids (the visitor's favourites), in the order asked; unknown ids are skipped. */
export async function GET(req: NextRequest) {
  const locale: Locale = req.nextUrl.searchParams.get("locale") === "en" ? "en" : "ru";
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[A-Za-z0-9._-]{1,128}$/.test(s) && !s.startsWith("drafts."))
    .slice(0, 100);
  if (!ids.length) return NextResponse.json({ cards: [] });
  const [rows, labels] = await Promise.all([getCardsByIds(ids), getLabels(locale)]);
  return NextResponse.json({ cards: rows.map((p) => toCard(p, locale, labels)) }, { headers: { "Cache-Control": "no-store" } });
}
