const KEY = "cactus-from";

/** Remember which catalog view (filters + page) a listing was opened from. */
export function rememberCatalogOrigin(id: string) {
  try {
    const p = location.pathname;
    if (p === "/" || p === "/en" || p === "/en/") sessionStorage.setItem(KEY, JSON.stringify({ href: p + location.search, id }));
  } catch {}
}

export function readCatalogOrigin(): { href: string; id: string } | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return v && typeof v.href === "string" && v.href.startsWith("/") && typeof v.id === "string" ? v : null;
  } catch {
    return null;
  }
}
