import type { Metadata } from "next";
import { SITE_URL } from "@/lib/contacts";

export const SITE_NAME = "Cactus Real Estate";
/** 1200x630 JPEG: Telegram / WhatsApp / Facebook previews need a plain JPEG/PNG at an absolute URL. */
export const OG_COVER = { url: `${SITE_URL}/images/og-cover.jpg`, width: 1200, height: 630, type: "image/jpeg" };

type OgImage = { url: string; width?: number; height?: number; type?: string; alt?: string };

/**
 * Full Open Graph + Twitter block for one page. A page's `openGraph` replaces the layout's
 * instead of merging, so every page sends all of it.
 */
export function social(locale: string, o: { title: string; description: string; path: string; image?: OgImage | null }): Pick<Metadata, "openGraph" | "twitter"> {
  const url = `${SITE_URL}${o.path === "/" ? "" : o.path}` || SITE_URL;
  const image = o.image ?? OG_COVER;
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
