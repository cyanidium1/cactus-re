export function formatPrice(price: number | null | undefined): string {
  if (price == null || Number.isNaN(Number(price))) return "—";
  // Same look as the old cards: "€ 125,000".
  return `€ ${Number(price).toLocaleString("en-US")}`;
}

export function formatArea(area: number | null | undefined): string | null {
  if (area == null || Number.isNaN(Number(area))) return null;
  const n = Number(area);
  return Number.isInteger(n) ? String(n) : n.toLocaleString("en-US", { maximumFractionDigits: 2 });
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
