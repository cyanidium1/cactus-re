/** Listing photo reference, small enough to ship to the client: Sanity asset hash + size. */
export type Photo = { id: string; w: number; h: number; ext: string };

const PROJECT = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "e3a1f8cg";
const BASE = `https://cdn.sanity.io/images/${PROJECT}/production/`;

/** image-<hash>-<w>x<h>-<ext> -> Photo */
export function photoFromRef(ref: string | undefined | null): Photo | null {
  const m = /^image-([a-f0-9]+)-(\d+)x(\d+)-([a-z0-9]+)$/i.exec(ref ?? "");
  return m ? { id: m[1], w: Number(m[2]), h: Number(m[3]), ext: m[4] } : null;
}

export function photoUrl(p: Photo, width: number, quality = 72): string {
  const w = Math.min(width, p.w);
  return `${BASE}${p.id}-${p.w}x${p.h}.${p.ext}?w=${w}&q=${quality}&fit=max&auto=format`;
}

export function photoSrcSet(p: Photo, widths: number[], quality = 72): string {
  const ws = [...new Set(widths.map((w) => Math.min(w, p.w)))];
  return ws.map((w) => `${photoUrl(p, w, quality)} ${w}w`).join(", ");
}

export const CARD_WIDTHS = [360, 480, 640, 800];
export const CARD_SIZES_GRID = "(min-width: 1280px) 400px, (min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw";
export const CARD_SIZES_LIST = "(min-width: 1024px) 380px, (min-width: 640px) 48vw, 100vw";
export const FULL_WIDTHS = [828, 1080, 1440, 1920];

/** 1200x630 JPEG crop of a listing photo for link previews (explicit fm=jpg: no WebP/AVIF for chat crawlers). */
export function ogPhotoUrl(p: Photo): string {
  return `${BASE}${p.id}-${p.w}x${p.h}.${p.ext}?w=1200&h=630&fit=crop&crop=entropy&fm=jpg&q=80`;
}
