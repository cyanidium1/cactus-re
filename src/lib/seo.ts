import { createHash } from "node:crypto";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/contacts";

export const SITE_NAME = "Cactus Real Estate";
/** Raise when the drawing in lib/og/card.tsx changes: chats keep a picture for as long as its address stays the same. */
const OG_DESIGN = 1;
const OG_SIZE = { width: 1200, height: 630, type: "image/jpeg" };

/** 1200x630 JPEG at an absolute URL, as Telegram / WhatsApp / Facebook need: the site's card, photo + wordmark + slogan. */
export const ogCover = (locale: string) => ({ url: `${SITE_URL}/og/site/${locale === "en" ? "en" : "ru"}.jpg?v=${OG_DESIGN}`, ...OG_SIZE });

/** A listing's card. `drawn` is everything written on it: when any of it changes, so does the address. */
export function ogListing(locale: string, id: string, drawn: unknown[]) {
  const v = createHash("sha1").update(JSON.stringify([OG_DESIGN, ...drawn])).digest("hex").slice(0, 8);
  return { url: `${SITE_URL}/og/property/${locale === "en" ? "en" : "ru"}/${id}.jpg?v=${v}`, ...OG_SIZE };
}

type OgImage = { url: string; width?: number; height?: number; type?: string; alt?: string };

/**
 * Full Open Graph + Twitter block for one page. A page's `openGraph` replaces the layout's
 * instead of merging, so every page sends all of it.
 */
export function social(locale: string, o: { title: string; description: string; path: string; image?: OgImage | null }): Pick<Metadata, "openGraph" | "twitter"> {
  const url = `${SITE_URL}${o.path === "/" ? "" : o.path}` || SITE_URL;
  const image = o.image ?? ogCover(locale);
  return {
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: locale === "ru" ? "ru_RU" : "en_US",
      alternateLocale: locale === "ru" ? ["en_US"] : ["ru_RU"],
      url,
      title: o.title,
      description: o.description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: o.title, description: o.description, images: [image.url] },
  };
}

export const localePath = (locale: string, path: string) => (locale === "ru" ? path : path === "/" ? "/en" : `/en${path}`);
