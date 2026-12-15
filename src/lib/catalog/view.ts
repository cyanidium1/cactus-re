import type { RawProperty } from "@/lib/sanity/queries";
import { photoFromRef, type Photo } from "@/lib/images";
import { clean, excerpt, formatArea, formatPrice } from "@/lib/format";

export type Locale = "ru" | "en";

export type CardData = {
  id: string;
  title: string;
  city: string | null;
  cityLabel: string | null;
  typeLabel: string | null;
  deal: "Sell" | "Rent" | null;
  price: string;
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
  return a || clean(locale === "ru" ? en : ru);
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

export function toCard(p: RawProperty, locale: Locale, labels: Labels): CardData {
  const deal = p.deal === "Sell" || p.deal === "Rent" ? p.deal : null;
  return {
    id: p._id,
    title: pick(locale, p.titleRussian, p.titleEnglish),
    city: p.city ?? null,
    cityLabel: p.city ? labels.city(p.city) : null,
    typeLabel: p.type ? labels.type(p.type) : null,
    deal,
    price: formatPrice(p.price),
    isRent: deal === "Rent",
    area: formatArea(p.areaActual),
    rooms: pick(locale, p.roomsRussian, p.roomsEnglish) || null,
    bathrooms: clean(p.bathroomNumber) || null,
    condition: pick(locale, p.stateRussian, p.stateEnglish) || null,
    excerpt: excerpt(pick(locale, p.descriptionRussian, p.descriptionEnglish), 260),
    photos: propertyPhotos(p),
  };
}
