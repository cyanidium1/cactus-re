import type { Range, RoomKey } from "@/lib/catalog/filters";

type T = (key: string) => string;

export function shortMoney(n: number, locale: string): string {
  if (n >= 1_000_000) {
    const v = +(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1);
    return locale === "ru" ? `${String(v).replace(".", ",")} млн` : `${v}M`;
  }
  if (n >= 1000) {
    const v = +(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1);
    return locale === "ru" ? `${String(v).replace(".", ",")} тыс.` : `${v}k`;
  }
  return String(n);
}

export function rangeLabel(r: Range, locale: string, t: T, kind: "price" | "area"): string {
  const f = (n: number) => (kind === "price" ? shortMoney(n, locale) : String(n));
  const unit = kind === "price" ? " €" : ` ${t("m2")}`;
  if (r.min && r.max) return `${f(r.min)} – ${f(r.max)}${unit}`;
  if (r.max) return `${t("to")} ${f(r.max)}${unit}`;
  if (r.min) return `${t("from")} ${f(r.min)}${unit}`;
  return t("any");
}

export function roomLabel(k: RoomKey, t: T): string {
  return k === "studio" ? t("studio") : k === "4" ? "4+" : `${k}+1`;
}

export function groupDigits(n: number | undefined): string {
  return n ? n.toLocaleString("ru-RU").replace(/ /g, " ") : "";
}

export function parseDigits(s: string): number | undefined {
  const n = Number(s.replace(/\D/g, ""));
  return n > 0 ? n : undefined;
}
