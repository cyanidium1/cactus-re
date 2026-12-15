import "server-only";
import { cache } from "react";
import { sanity } from "./client";
import type { SanityImage } from "./image";
import { roomKey, type IndexItem } from "@/lib/catalog/filters";

export type RawProperty = {
  _id: string;
  _createdAt?: string;
  titleEnglish?: string | null;
  titleRussian?: string | null;
  city?: string | null;
  type?: string | null;
  deal?: string | null;
  descriptionEnglish?: string | null;
  descriptionRussian?: string | null;
  locationGmapsLink?: string | null;
  areaActual?: number | null;
  areaCertificate?: number | null;
  price?: number | null;
  stateEnglish?: string | null;
  stateRussian?: string | null;
  roomsEnglish?: string | null;
  roomsRussian?: string | null;
  bathroomNumber?: string | null;
  youtubeLink?: string | null;
  mainPhoto?: SanityImage | null;
  allPhotos?: SanityImage[] | null;
};

const FIELDS = `
  _id,
  _createdAt,
  titleEnglish,
  titleRussian,
  "city": cityName->name,
  "type": typeOfProperty->value,
  "deal": sellOrRent->value,
  areaActual,
  areaCertificate,
  price,
  stateEnglish,
  stateRussian,
  roomsEnglish,
  roomsRussian,
  bathroomNumber,
  mainPhoto{_type, asset, crop, hotspot},
  allPhotos[]{_type, _key, asset, crop, hotspot}
`;

/** Light index of every listing: filtering, sorting and counts run on this. */
export const getCatalogIndex = cache(async (): Promise<IndexItem[]> => {
  const rows = await sanity.fetch<
    { id: string; createdAt: string; price: number | null; area: number | null; city: string | null; type: string | null; deal: string | null; rooms: string | null }[]
  >(`*[_type == "property"]{
    "id": _id,
    "createdAt": _createdAt,
    price,
    "area": areaActual,
    "city": cityName->name,
    "type": typeOfProperty->value,
    "deal": sellOrRent->value,
    "rooms": roomsEnglish
  }`);
  return rows.map((r) => ({
    id: r.id,
    createdAt: r.createdAt,
    price: typeof r.price === "number" ? r.price : null,
    area: typeof r.area === "number" ? r.area : null,
    city: r.city ?? null,
    type: r.type ?? null,
    deal: r.deal ?? null,
    rooms: roomKey(r.rooms),
  }));
});

export async function getCardsByIds(ids: string[]): Promise<RawProperty[]> {
  if (!ids.length) return [];
  const rows = await sanity.fetch<RawProperty[]>(
    `*[_type == "property" && _id in $ids]{ ${FIELDS}, descriptionEnglish, descriptionRussian }`,
    { ids },
  );
  const byId = new Map(rows.map((r) => [r._id, r]));
  return ids.map((id) => byId.get(id)).filter((r): r is RawProperty => Boolean(r));
}

export const getProperty = cache(async (id: string): Promise<RawProperty | null> => {
  if (!/^[A-Za-z0-9._-]{1,128}$/.test(id) || id.startsWith("drafts.")) return null;
  return sanity.fetch<RawProperty | null>(
    `*[_type == "property" && _id == $id][0]{ ${FIELDS}, descriptionEnglish, descriptionRussian, locationGmapsLink, youtubeLink }`,
    { id },
  );
});

export async function getAllPropertyIds(): Promise<{ id: string; updatedAt: string }[]> {
  return sanity.fetch(`*[_type == "property"] | order(_createdAt desc){ "id": _id, "updatedAt": _updatedAt }`);
}
