import type { RawProperty } from "@/lib/sanity/queries";
import { photoFromRef, type Photo } from "@/lib/images";
import { capitalize, clean, excerpt, formatArea, formatPrice, formatPricePerM2, tidyTitle } from "@/lib/format";

export type Locale = "ru" | "en";

export type CardData = {
  id: string;
  title: string;
  city: string | null;
  cityLabel: string | null;
  typeLabel: string | null;
  deal: "Sell" | "Rent" | null;
  price: string;
  /** "1 494 €/м²", sales only */
  ppm: string | null;
  isRent: boolean;
  area: string | null;
  rooms: string | null;
  bathrooms: string | null;
  condition: string | null;
  excerpt: string;
  photos: Photo[];
};

export function pick(locale: Locale, ru?: string | null, en?: string | null): string {
  const a = clean(locale === "ru" ? ru : en);
  const v = a || clean(locale === "ru" ? en : ru);
  // a Russian word left in an English field ("Студия with sea view") reads as English
  return locale === "en" && a ? a.replace(/Студи[яию]/g, "Studio").replace(/студи[яию]/g, "studio") : v;
}

export function propertyPhotos(p: Pick<RawProperty, "mainPhoto" | "allPhotos">): Photo[] {
  const seen = new Set<string>();
  const out: Photo[] = [];
  for (const img of [p.mainPhoto, ...(p.allPhotos ?? [])]) {
    const photo = photoFromRef(img?.asset?._ref);
    if (photo && !seen.has(photo.id)) {
      seen.add(photo.id);
      out.push(photo);
    }
  }
  return out;
}

type Labels = { city: (c: string) => string; type: (t: string) => string };

/** Some English room fields were typed in Russian in the admin ("Студия"): show them in English. */
export function roomsLabel(locale: Locale, v: string): string | null {
  if (!v) return null;
  if (locale !== "en" || !/[а-яё]/i.test(v)) return v;
  return v
    .replace(/студи[яию]/gi, "Studio")
    .replace(/свободн\S* планировк\S*/gi, "Open plan")
    .replace(/спальн\S*/gi, "bedrooms")
    .replace(/комнат\S*/gi, "rooms");
}

export function toCard(p: RawProperty, locale: Locale, labels: Labels): CardData {
  const deal = p.deal === "Sell" || p.deal === "Rent" ? p.deal : null;
  return {
    id: p._id,
    title: tidyTitle(pick(locale, p.titleRussian, p.titleEnglish)),
    city: p.city ?? null,
    cityLabel: p.city ? labels.city(p.city) : null,
    typeLabel: p.type ? labels.type(p.type) : null,
    deal,
    price: formatPrice(p.price, locale),
    ppm: deal === "Sell" ? formatPricePerM2(p.price, p.areaActual, locale) : null,
    isRent: deal === "Rent",
    area: formatArea(p.areaActual, locale),
    rooms: capitalize(roomsLabel(locale, pick(locale, p.roomsRussian, p.roomsEnglish)) ?? "") || null,
    bathrooms: clean(p.bathroomNumber) || null,
    condition: capitalize(pick(locale, p.stateRussian, p.stateEnglish)) || null,
    excerpt: excerpt(pick(locale, p.descriptionRussian, p.descriptionEnglish), 260),
    photos: propertyPhotos(p),
  };
}
