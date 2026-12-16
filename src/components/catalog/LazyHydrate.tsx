"use client";

import { use } from "react";

/**
 * Lazy hydration for the cards below the fold.
 *
 * During the first hydration a card that is not on screen suspends on a
 * promise; React keeps its server HTML untouched (a dehydrated Suspense
 * boundary) and hydrates it when the promise resolves: when the card comes
 * within ~800 px of the screen, is pointed at, touched or focused, or, after
 * the page has loaded, in the browser's idle time one card per slot (each a
 * short task, so nothing blocks the main thread). Cards rendered on the client
 * (appended by "Show more", a new filter) never wait: they have no server HTML.
 *
 * Results keeps each card's element stable, so a dehydrated card never gets new
 * props while it waits (React would then drop its server HTML).
 */
type Wait = { promise: Promise<void>; resolve: () => void };
const waits = new Map<string, Wait>();
let firstHydrationDone = false;
const EVENTS = ["pointerenter", "pointerdown", "touchstart", "focusin"] as const;

function waitFor(id: string): Promise<void> | null {
  if (typeof window === "undefined") return null;
  const known = waits.get(id);
  if (known) return known.promise;
  if (firstHydrationDone) return null;
  const el = document.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.top < innerHeight + 200 && r.bottom > -200) return null; // on screen: hydrate with the page
  let resolve!: () => void;
  const promise = new Promise<void>((res) => (resolve = res));
  const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && done(), { rootMargin: "800px 0px" });
  const done = () => {
    io.disconnect();
    for (const ev of EVENTS) el.removeEventListener(ev, done, true);
    resolve();
  };
  io.observe(el);
  for (const ev of EVENTS) el.addEventListener(ev, done, { capture: true, passive: true });
  waits.set(id, { promise, resolve: done });
  return promise;
}

/** The catalog has mounted: new cards render at once; the waiting ones wake up in idle time after load. */
export function markHydrated() {
  if (firstHydrationDone) return;
  firstHydrationDone = true;
  const idle = (cb: () => void) =>
    typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(cb, { timeout: 2000 }) : setTimeout(cb, 60);
  const drain = () => {
    const next = [...waits.values()].find((w) => !(w as Wait & { fired?: boolean }).fired) as (Wait & { fired?: boolean }) | undefined;
    if (!next) return;
    next.fired = true;
    next.resolve();
    idle(drain);
  };
  const start = () => window.setTimeout(() => idle(drain), 2500);
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}

export function LazyHydrate({ id, children }: { id: string; children: React.ReactNode }) {
  const p = waitFor(id);
  if (p) use(p);
  return <>{children}</>;
}
