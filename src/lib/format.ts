type L = "ru" | "en";

/** "90 000 €" on the Russian site, "€90,000" on the English one. */
export function formatPrice(price: number | null | undefined, locale: L = "ru"): string {
  if (price == null || Number.isNaN(Number(price))) return "—";
  const n = Math.round(Number(price));
  return locale === "en" ? `€${n.toLocaleString("en-US")}` : `${n.toLocaleString("ru-RU")}\u00a0€`;
}

/** Price per square metre, the number buyers compare by: "1 494 €/м²". Sales with a known area only. */
export function formatPricePerM2(price: number | null | undefined, area: number | null | undefined, locale: L = "ru"): string | null {
  const p = Number(price);
  const a = Number(area);
  if (!price || !area || !(p > 0) || !(a > 0)) return null;
  const n = Math.round(p / a);
  return locale === "en" ? `€${n.toLocaleString("en-US")}/m²` : `${n.toLocaleString("ru-RU")}\u00a0€/м²`;
}

/** "60,24" in Russian, "60.24" in English. */
export function formatArea(area: number | null | undefined, locale: L = "ru"): string | null {
  if (area == null || Number.isNaN(Number(area))) return null;
  const n = Number(area);
  return n.toLocaleString(locale === "en" ? "en-US" : "ru-RU", { maximumFractionDigits: 2 });
}

/** One unit spelling in titles typed by hand: "60,24 м.кв." / "54 кв.м" → "60,24 м²", "51 sq.m" → "51 m²". */
export function tidyTitle(s: string): string {
  return s
    .replace(/(\d)\s*(?:м\.?\s?кв|кв\.?\s?м)\.?(?![а-яёa-z])/gi, "$1 м²")
    .replace(/(\d)\s*(?:sq\.?\s?m|m\.?\s?sq|sqm)\.?(?![a-zа-яё])/gi, "$1 m²");
}

/** "студия" → "Студия" (room fields are typed in either case). */
export function capitalize(s: string): string {
  return s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s;
}

export function clean(s: string | null | undefined): string {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

export function excerpt(text: string | null | undefined, max = 280): string {
  const t = clean(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : max)}…`;
}
