import { getTranslations } from "next-intl/server";
import { getProperty } from "@/lib/sanity/queries";
import { getLabels } from "@/lib/catalog/labels";
import { toCard, type Locale } from "@/lib/catalog/view";
import { ogPhotoUrl } from "@/lib/images";
import { renderCard } from "@/lib/og/card";

/**
 * /og/property/ru/<id>.jpg?v=…: a listing's preview, its photo with the type, city, price, rooms and area.
 * Not ISR (that would spend the ISR write quota on every listing): the CDN keeps it, and `v` changes
 * with the listing (see ogPropertyUrl), so a new price is a new address for the chats too.
 */
export async function GET(_: Request, { params }: { params: Promise<{ locale: string; file: string }> }) {
  const { locale: raw, file } = await params;
  if ((raw !== "ru" && raw !== "en") || !file.endsWith(".jpg")) return new Response("Not found", { status: 404 });
  const locale: Locale = raw;
  const p = await getProperty(file.slice(0, -4));
  if (!p) return new Response("Not found", { status: 404 });

  const [labels, tc, tf, tp] = await Promise.all([
    getLabels(locale),
    getTranslations({ locale, namespace: "card" }),
    getTranslations({ locale, namespace: "filters" }),
    getTranslations({ locale, namespace: "property" }),
  ]);
  const c = toCard(p, locale, labels);
  const photo = c.photos[0] ? ogPhotoUrl(c.photos[0]) : null;
  const jpg = await renderCard({
    photo,
    title: [c.typeLabel, c.cityLabel].filter(Boolean).join(" · ") || c.title,
    badge: c.deal ? tp(c.deal === "Sell" ? "sell" : "rent") : null,
    price: p.price ? c.price + (c.isRent ? ` ${tc("perMonth")}` : "") : null,
    chips: [c.rooms && /^\d+$/.test(c.rooms) ? `${tc("rooms")}: ${c.rooms}` : c.rooms, c.area ? `${c.area} ${tf("m2")}` : null].filter((x): x is string => x != null && x.length <= 24),
  });
  return new Response(new Uint8Array(jpg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=2592000" },
  });
}
