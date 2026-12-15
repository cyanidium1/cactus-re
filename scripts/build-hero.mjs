// Builds light webp versions of the three hero photos (public/images/slider1-3.jpg).
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const WIDTHS = [640, 1080, 1600, 2400];
await mkdir("public/images/hero", { recursive: true });
for (const n of [1, 2, 3]) {
  const src = `public/images/slider${n}.jpg`;
  const meta = await sharp(src).metadata();
  for (const w of WIDTHS) {
    const out = `public/images/hero/slider${n}-${w}.webp`;
    // phones get a taller crop of the centre so the photo is not a thin strip
    const pipeline = sharp(src).rotate();
    if (w <= 640) pipeline.resize({ width: w, height: Math.round(w * 0.9), fit: "cover", position: "centre" });
    else pipeline.resize({ width: Math.min(w, meta.width) });
    const info = await pipeline.webp({ quality: w <= 640 ? 62 : 66, effort: 6 }).toFile(out);
    console.log(out, info.width + "x" + info.height, Math.round(info.size / 1024) + " KB");
  }
}
