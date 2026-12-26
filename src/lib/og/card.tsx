import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { LOGO_PATH } from "@/components/ui/logoPath";

/**
 * The picture a chat shows for a link (Telegram, WhatsApp, Facebook), drawn the
 * way Domlivo draws it: a full-bleed photo, the wordmark on top, what the link
 * is about at the bottom. Cactus fonts, capitals and green.
 */
export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
const GREEN = "#11693d";
const DOMAIN = "cactus-realestate.com";
const DIR = path.join(process.cwd(), "src/assets/og");

// The site's own fonts as TTF (the renderer reads no WOFF2): latin and cyrillic files of one family back each other up.
const FONTS = [
  { name: "Unbounded", weight: 600, file: "Unbounded-600-latin.ttf" },
  { name: "Unbounded Cyrillic", weight: 600, file: "Unbounded-600-cyrillic.ttf" },
  { name: "Onest", weight: 500, file: "Onest-500-latin.ttf" },
  { name: "Onest Cyrillic", weight: 500, file: "Onest-500-cyrillic.ttf" },
  { name: "Onest", weight: 700, file: "Onest-700-latin.ttf" },
  { name: "Onest Cyrillic", weight: 700, file: "Onest-700-cyrillic.ttf" },
] as const;
const DISPLAY = "Unbounded, Unbounded Cyrillic";
const TEXT = "Onest, Onest Cyrillic";

let fonts: Promise<{ name: string; weight: 500 | 600 | 700; style: "normal"; data: Buffer }[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all(FONTS.map(async (f) => ({ name: f.name, weight: f.weight, style: "normal" as const, data: await readFile(path.join(DIR, f.file)) }))).catch((e) => {
    fonts = null; // try again on the next request
    throw e;
  });
  return fonts;
}

const dataUrl = (type: string, data: Buffer) => `data:${type};base64,${data.toString("base64")}`;
const LOGO = dataUrl("image/svg+xml", Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16000 3000" width="1600" height="300"><path fill="#fff" d="${LOGO_PATH}"/></svg>`));

/** The listing's photo, or the beach from the home page when it has none or it does not load. */
async function background(url: string | null): Promise<string> {
  if (url) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(6000), cache: "no-store" });
      if (r.ok) return dataUrl("image/jpeg", Buffer.from(await r.arrayBuffer()));
    } catch {
      /* fall through to the beach */
    }
  }
  return dataUrl("image/jpeg", await readFile(path.join(DIR, "beach.jpg")));
}

export type OgCard = {
  photo: string | null;
  /** bottom line, set in capitals */
  title: string;
  /** white pill in the top right corner: "Продажа" */
  badge?: string | null;
  /** green pill: the price */
  price?: string | null;
  chips?: string[];
  /** the site's own card: bigger wordmark, no pills */
  cover?: boolean;
};

export async function renderCard(c: OgCard): Promise<Buffer> {
  const [photo, fontData] = await Promise.all([background(c.photo), loadFonts()]);
  const logoH = c.cover ? 104 : 88;
  const title = c.title.toLocaleUpperCase();
  const png = await new ImageResponse(
    (
      <div style={{ width: OG_WIDTH, height: OG_HEIGHT, display: "flex", position: "relative", fontFamily: TEXT, color: "#fff", background: "#0b1215" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" width={OG_WIDTH} height={OG_HEIGHT} style={{ position: "absolute", top: 0, left: 0, width: OG_WIDTH, height: OG_HEIGHT, objectFit: "cover" }} />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: OG_WIDTH,
            height: OG_HEIGHT,
            background: "linear-gradient(180deg, rgba(5,12,10,0.76) 0%, rgba(5,12,10,0.18) 34%, rgba(5,12,10,0.24) 55%, rgba(5,12,10,0.92) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 0, left: 0, width: OG_WIDTH, height: OG_HEIGHT, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "48px 56px 52px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} alt="" width={(logoH * 16) / 3} height={logoH} style={{ width: (logoH * 16) / 3, height: logoH, marginLeft: -8 }} />
            {c.badge ? <div style={{ display: "flex", padding: "12px 26px", borderRadius: 999, background: "#fff", color: GREEN, fontSize: 28, fontWeight: 700 }}>{c.badge}</div> : null}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "block", lineClamp: c.cover ? 3 : 2, maxWidth: 1088, fontFamily: DISPLAY, fontSize: title.length > 30 ? 46 : 54, fontWeight: 600, lineHeight: 1.14, letterSpacing: -1 }}>{title}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 28 }}>
              {c.price ? <div style={{ display: "flex", padding: "13px 30px", borderRadius: 999, background: GREEN, fontSize: 42, fontWeight: 700, whiteSpace: "nowrap" }}>{c.price}</div> : null}
              {(c.chips ?? []).map((t) => (
                <div key={t} style={{ display: "flex", padding: "14px 26px", borderRadius: 999, background: "rgba(5,12,10,0.55)", border: "1px solid rgba(255,255,255,0.4)", fontSize: 32, fontWeight: 500, whiteSpace: "nowrap" }}>
                  {t}
                </div>
              ))}
              {c.cover ? <div style={{ display: "flex", fontSize: 32, fontWeight: 500, color: "rgba(255,255,255,0.88)" }}>{DOMAIN}</div> : null}
            </div>
          </div>
        </div>
      </div>
    ),
    { width: OG_WIDTH, height: OG_HEIGHT, fonts: fontData },
  ).arrayBuffer();
  // JPEG, not the renderer's ~900 KB PNG: WhatsApp drops heavy previews
  return sharp(Buffer.from(png)).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}
