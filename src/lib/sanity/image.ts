import imageUrlBuilder from "@sanity/image-url";
import { SANITY_DATASET, SANITY_PROJECT_ID } from "./client";

export type SanityImage = {
  _type?: string;
  _key?: string;
  asset?: { _ref?: string; _id?: string; url?: string };
  crop?: unknown;
  hotspot?: unknown;
};

const builder = imageUrlBuilder({ projectId: SANITY_PROJECT_ID, dataset: SANITY_DATASET });

/** Plain original URL, exactly as the old site built it (used by the XML feed). */
export function originalUrl(image: SanityImage): string {
  return builder.image(image).url();
}

export function imageUrl(image: SanityImage, width: number, quality = 72): string {
  return builder.image(image).width(width).quality(quality).auto("format").fit("max").url();
}

/** srcset straight from cdn.sanity.io: no Vercel image optimiser in between. */
export function imageSrcSet(image: SanityImage, widths: number[], quality = 72): string {
  return widths.map((w) => `${imageUrl(image, w, quality)} ${w}w`).join(", ");
}

/** Width/height from the asset id: image-<hash>-<w>x<h>-<ext>. */
export function imageDimensions(image: SanityImage): { width: number; height: number } | null {
  const ref = image.asset?._ref || image.asset?._id || "";
  const m = /-(\d+)x(\d+)-[a-z]+$/.exec(ref);
  return m ? { width: Number(m[1]), height: Number(m[2]) } : null;
}

export function assetKey(image: SanityImage): string {
  return image.asset?._ref || image.asset?._id || image._key || "";
}
