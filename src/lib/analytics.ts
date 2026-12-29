/**
 * Events for Google Analytics and Yandex Metrika. The counters load on the visitor's first
 * action (see Analytics.tsx), so anything tracked before that waits here and is sent once they start.
 */
export const GA_ID = "G-0P0PSTJXSX";
export const YM_ID = 103482760;

export type EventName =
  | "whatsapp_click"
  | "telegram_click"
  | "phone_click"
  | "email_click"
  | "social_click"
  | "contact_open"
  | "request_open"
  | "quick_question"
  | "share_click"
  | "lead_sent";
type Params = Record<string, string | undefined>;

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    ym?: ((...args: unknown[]) => void) & { a?: unknown[]; l?: number };
  }
}

const waiting: [EventName, Params][] = [];

function send(name: EventName, params: Params) {
  window.gtag?.("event", name, { ...params, transport_type: "beacon" });
  window.ym?.(YM_ID, "reachGoal", name, params);
  // shows in Metrika's "Visit parameters" report even before a goal with this name is created there
  window.ym?.(YM_ID, "params", { [name]: params.place ?? "page" });
}

export function track(name: EventName, params: Params = {}) {
  const listing = params.listing ?? /\/property\/([\w.-]+)/.exec(window.location.pathname)?.[1];
  const full: Params = Object.fromEntries(Object.entries({ ...params, listing }).filter(([, v]) => v));
  if (window.gtag && window.ym) send(name, full);
  else waiting.push([name, full]);
}

export function flushTracked() {
  for (const [name, params] of waiting.splice(0)) send(name, params);
}

/** Every contact link on the site, wherever it is, by its address; `data-place` on an ancestor says where it was. */
export function trackContactLink(e: MouseEvent) {
  if (e.type === "auxclick" && e.button !== 1) return;
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
  if (!a) return;
  const href = a.href;
  const social = /(?:\/\/|\.)(instagram|facebook|tiktok)\.com\//.exec(href)?.[1];
  const name: EventName | null = /whatsapp\.com\/send|\/\/wa\.me\//.test(href)
    ? "whatsapp_click"
    : /\/\/t\.me\//.test(href)
      ? "telegram_click"
      : href.startsWith("tel:")
        ? "phone_click"
        : href.startsWith("mailto:")
          ? "email_click"
          : social
            ? "social_click"
            : null;
  if (!name) return;
  track(name, {
    place: a.closest<HTMLElement>("[data-place]")?.dataset.place ?? "page",
    listing: /%2Fproperty%2F([\w.-]+)/i.exec(href)?.[1],
    network: social,
  });
}
