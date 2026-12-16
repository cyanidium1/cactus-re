"use client";

import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { CardData } from "@/lib/catalog/view";
import { activeFilterCount, EMPTY_FILTERS, filtersToQuery } from "@/lib/catalog/filters";
import { CARD_SIZES_GRID, CARD_SIZES_LIST, photoSrcSet, photoUrl, CARD_WIDTHS } from "@/lib/images";
import { cn } from "@/lib/cn";
import { useCatalog } from "./CatalogProvider";
import { PropertyCard } from "./PropertyCard";
import { Pagination } from "./Pagination";
import { isReturnVisit, readFeed, writeFeed, type FeedSnapshot } from "./origin";
import { LazyHydrate, markHydrated } from "./LazyHydrate";

type Batch = { cards: CardData[]; page: number; totalPages: number; total: number };

/**
 * The catalog feed. The server renders the page in the URL (`?page=N`, what
 * crawlers and shared links get); "Show more" appends the next pages in place
 * from /api/catalog, the next batch being fetched (and its first photos
 * preloaded) before the visitor asks for it. The feed is kept in
 * sessionStorage, so Back from a listing rebuilds every appended card and puts
 * the opened card where it was on the screen.
 */
export function Results({ cards, page, totalPages, total }: { cards: CardData[]; page: number; totalPages: number; total: number }) {
  const t = useTranslations("filters");
  const locale = useLocale();
  const { filters, pending, apply } = useCatalog();
  const list = filters.view === "list";
  const small = filters.view === "small";
  const key = `${locale}|${filtersToQuery({ ...filters, page })}`;

  const [extra, setExtra] = useState<CardData[]>([]);
  const [last, setLast] = useState(page);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const restoreTo = useRef<FeedSnapshot | null>(null);
  const batches = useRef(new Map<string, Promise<Batch | null>>());
  const ready = useRef(false);

  const fetchBatch = useCallback(
    (p: number) => {
      const id = `${key}#${p}`;
      let job = batches.current.get(id);
      if (!job) {
        const q = new URLSearchParams(filtersToQuery({ ...filters, page: p }).replace(/^\?/, ""));
        q.set("page", String(p));
        q.set("locale", locale);
        job = fetch(`/api/catalog?${q}`)
          .then((r) => (r.ok ? (r.json() as Promise<Batch>) : null))
          .catch(() => null);
        job.then((b) => !b && batches.current.delete(id));
        batches.current.set(id, job);
      }
      return job;
    },
    [key, filters, locale],
  );

  // A new view (filters, sort, page size, page in the URL) starts a fresh feed,
  // unless the visitor is coming back to the one they left.
  useLayoutEffect(() => {
    ready.current = false;
    const snap = readFeed();
    if (snap && snap.key === key && isReturnVisit()) {
      setExtra(snap.extra);
      setLast(snap.extra.length || !(snap as { refetch?: boolean }).refetch ? snap.last : page);
      restoreTo.current = snap;
      if ((snap as { refetch?: boolean }).refetch && snap.last > page) {
        // storage was full: fetch the appended pages again, then restore the position
        Promise.all(Array.from({ length: snap.last - page }, (_, i) => fetchBatch(page + 1 + i))).then((bs) => {
          setExtra(bs.flatMap((b) => b?.cards ?? []));
          setLast(snap.last);
        });
      }
    } else {
      // no new array when there is nothing to drop: an extra render now would touch the sleeping cards
      setExtra((x) => (x.length ? [] : x));
      setLast(page);
      restoreTo.current = null;
    }
    setFailed(false);
    ready.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Put the opened card back where it was on the screen (the browser and the
  // router may restore an older scroll position a frame later: repeat briefly,
  // unless the visitor starts scrolling).
  useLayoutEffect(() => {
    const snap = restoreTo.current;
    if (!snap) return;
    const target = () => {
      const el = snap.anchorId ? document.querySelector(`[data-card-id="${CSS.escape(snap.anchorId)}"]`) : null;
      if (el) return el.getBoundingClientRect().top + window.scrollY - (snap.anchorTop ?? 120);
      return snap.y ?? null;
    };
    const go = () => {
      const y = target();
      if (y != null && Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
    };
    if (snap.extra.length && !extra.length) return; // wait for the restored cards
    go();
    let stop = false;
    const cancel = () => (stop = true);
    window.addEventListener("wheel", cancel, { once: true, passive: true });
    window.addEventListener("touchstart", cancel, { once: true, passive: true });
    window.addEventListener("keydown", cancel, { once: true });
    const timers = [0, 60, 180, 400].map((ms) => setTimeout(() => !stop && go(), ms));
    restoreTo.current = null;
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", cancel);
    };
  }, [extra]);

  // Keep the snapshot current (the anchor is added when a card is opened).
  useEffect(() => {
    if (!ready.current) return;
    const prev = readFeed();
    writeFeed({ ...(prev?.key === key ? prev : {}), key, extra, last });
  }, [key, extra, last]);

  const shown = useMemo(() => {
    const seen = new Set(cards.map((c) => c.id));
    return [...cards, ...extra.filter((c) => !seen.has(c.id) && seen.add(c.id))];
  }, [cards, extra]);

  const hasMore = last < totalPages;

  useEffect(() => markHydrated(), []);

  // One element per card, reused while the card and the view stay the same: a card still
  // waiting for lazy hydration must never get new props (React would drop its server HTML).
  const elements = useRef(new Map<string, { card: CardData; view: string; el: React.ReactElement }>());
  const cardEls = shown.map((c, i) => {
    const prev = elements.current.get(c.id);
    if (prev && prev.card === c && prev.view === filters.view) return prev.el;
    const el = (
      <Suspense key={c.id} fallback={null}>
        <LazyHydrate id={c.id}>
          <PropertyCard card={c} view={filters.view} priority={i < 2} />
        </LazyHydrate>
      </Suspense>
    );
    elements.current.set(c.id, { card: c, view: filters.view, el });
    return el;
  });

  // The next batch is fetched ahead and the first photo of each card warmed,
  // so "Show more" appends at once.
  const prefetchNext = useCallback(() => {
    if (!hasMore) return;
    fetchBatch(last + 1).then((b) => {
      if (!b) return;
      const sizes = list ? CARD_SIZES_LIST : CARD_SIZES_GRID;
      for (const c of b.cards.slice(0, 6)) {
        const p = c.photos[0];
        if (!p) continue;
        const img = new Image();
        img.decoding = "async";
        img.sizes = sizes;
        img.srcset = photoSrcSet(p, CARD_WIDTHS);
        img.src = photoUrl(p, 640);
      }
    });
  }, [hasMore, fetchBatch, last, list]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    setFailed(false);
    const b = await fetchBatch(last + 1);
    setLoading(false);
    if (!b) return setFailed(true);
    setExtra((x) => [...x, ...b.cards]);
    setLast(last + 1);
  }, [loading, hasMore, fetchBatch, last]);

  // After a batch lands, warm the one after it while the visitor looks at this one.
  useEffect(() => {
    if (!hasMore || last === page) return;
    // a short pause instead of requestIdleCallback (Safari has none): the appended cards paint first
    const id = window.setTimeout(prefetchNext, 400);
    return () => clearTimeout(id);
  }, [last, page, hasMore, prefetchNext]);

  if (!cards.length) {
    return (
      <div className="tile mt-6 flex flex-col items-center gap-4 px-6 py-14 text-center">
        <p className="max-w-md text-[#33413e] dark:text-[#cfd8d5]">{t("empty")}</p>
        {activeFilterCount(filters) > 0 && (
          <button type="button" className="btn btn-primary" onClick={() => apply({ ...EMPTY_FILTERS, sort: filters.sort, perPage: filters.perPage, view: filters.view })}>
            {t("reset")}
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      {pending && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden" role="progressbar" aria-label={t("loading")} data-catalog-progress>
          <div className="h-full w-2/5 animate-progress rounded-full bg-[#22c55e] shadow-[0_0_10px_#22c55e]" />
        </div>
      )}
      <div
        className={cn(
          "mt-4 grid gap-4 transition-opacity duration-200 lg:gap-5",
          list ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-1" : small ? "grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
          pending && "opacity-50",
        )}
        aria-busy={pending || loading}
        data-results
      >
        {/* One Suspense boundary per card; cards below the fold hydrate lazily (LazyHydrate). */}
        {cardEls}
        {loading &&
          Array.from({ length: Math.min(filters.perPage, total - shown.length, 6) }, (_, i) => (
            <div key={`sk${i}`} className="overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-card)] dark:bg-[#111415]" aria-hidden="true" data-skeleton>
              <div className="aspect-[4/3] animate-pulse bg-[#dfe6e3] dark:bg-[#1b1f21]" />
              <div className="space-y-3 p-4 sm:p-5">
                <div className="h-6 w-1/3 animate-pulse rounded bg-[#dfe6e3] dark:bg-[#1b1f21]" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-[#dfe6e3] dark:bg-[#1b1f21]" />
                <div className="h-4 w-3/5 animate-pulse rounded bg-[#dfe6e3] dark:bg-[#1b1f21]" />
              </div>
            </div>
          ))}
      </div>
      <Pagination
        page={page}
        last={last}
        totalPages={totalPages}
        total={total}
        shown={shown.length}
        loading={loading}
        failed={failed}
        onMore={loadMore}
        onNear={prefetchNext}
      />
    </>
  );
}
