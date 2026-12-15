import type { MetadataRoute } from "next";
import { getAllPropertyIds } from "@/lib/sanity/queries";
import { SITE_URL } from "@/lib/contacts";

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entry = (path: string, lastModified?: string): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path || "/"}`,
    lastModified,
    alternates: { languages: { ru: `${SITE_URL}${path || "/"}`, en: `${SITE_URL}/en${path}` } },
  });
  const ids = await getAllPropertyIds();
  return [entry(""), entry("/contact"), entry("/privacy"), ...ids.map((p) => entry(`/property/${p.id}`, p.updatedAt))];
}
