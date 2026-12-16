import type { CardData } from "@/lib/catalog/view";

const KEY = "cactus-from";
const FEED = "cactus-feed";

/**
 * The catalog feed as the visitor left it: which view (`key` = locale + query),
 * the cards appended by "Show more", the last page loaded, and the card they
 * opened with its distance from the top of the screen. Back from a listing
 * rebuilds exactly that, so the visitor lands on the same card.
 */
export type FeedSnapshot = {
  key: string;
  extra: CardData[];
  last: number;
  anchorId?: string;
  anchorTop?: number;
  y?: number;
};

/** Remember which catalog view (filters + page) a listing was opened from, and where on the feed. */
export function rememberCatalogOrigin(id: string) {
  try {
    const p = location.pathname;
    if (p === "/" || p === "/en" || p === "/en/") sessionStorage.setItem(KEY, JSON.stringify({ href: p + location.search, id }));
    const snap = readFeed();
    const el = document.querySelector(`[data-card-id="${CSS.escape(id)}"]`);
    if (snap && el) writeFeed({ ...snap, anchorId: id, anchorTop: el.getBoundingClientRect().top, y: window.scrollY });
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

export function readFeed(): FeedSnapshot | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(FEED) ?? "null");
    return v && typeof v.key === "string" && Array.isArray(v.extra) && Number.isInteger(v.last) ? v : null;
  } catch {
    return null;
  }
}

export function writeFeed(s: FeedSnapshot) {
  try {
    sessionStorage.setItem(FEED, JSON.stringify(s));
  } catch {
    // storage full: keep the position at least, the appended cards are fetched again
    try {
      sessionStorage.setItem(FEED, JSON.stringify({ ...s, extra: [], last: s.last, refetch: true }));
    } catch {}
  }
}

// Back/forward inside the app arrives as popstate; a reload or a return from
// another site shows in the document's navigation entry (first render only).
let lastPop = -1e9;
let firstRender = true;
if (typeof window !== "undefined") window.addEventListener("popstate", () => (lastPop = performance.now()));

/** True when the catalog is being shown again by Back/Forward or a reload, not by a fresh visit or a filter change. */
export function isReturnVisit(): boolean {
  if (typeof window === "undefined") return false;
  const first = firstRender;
  firstRender = false;
  if (performance.now() - lastPop < 4000) return true;
  if (!first) return false;
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return nav?.type === "back_forward" || nav?.type === "reload";
}
