"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CardData } from "@/lib/catalog/view";
import { CARD_SIZES_GRID, CARD_SIZES_LIST, CARD_WIDTHS, photoSrcSet, photoUrl } from "@/lib/images";
import { AreaIcon, BathIcon, BedIcon, Camera, ChevronLeft, ChevronRight, Expand, MapPin } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { rememberCatalogOrigin } from "./origin";

const loadLightbox = () => import("./Lightbox");
const Lightbox = dynamic(loadLightbox, { ssr: false });

type Props = {
  card: CardData;
  view?: "grid" | "list" | "small";
  /** first cards on the page: eager image + high fetch priority (LCP) */
  priority?: boolean;
};

function useNearViewport<T extends Element>(ref: React.RefObject<T | null>, margin = "300px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (!("IntersectionObserver" in window)) return setNear(true);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}

function PropertyCardImpl({ card, view = "grid", priority = false }: Props) {
  const t = useTranslations("card");
  const tf = useTranslations("filters");
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const root = useRef<HTMLElement>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number; axis: "x" | "y" | null; inside: boolean } | null>(null);
  const swiped = useRef(false);
  const near = useNearViewport(root);
  const photos = card.photos;
  const count = photos.length;
  const href = `/property/${card.id}`;
  const isList = view === "list";
  // two compact columns on phones; from 640 px it is the normal card
  const S = view === "small";

  const go = useCallback((d: number) => setIndex((i) => (i + d + count) % count), [count]);

  const stop = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  // Swipe is read on the whole card (the photo sits under the card's link overlay).
  function onTouchStart(e: React.TouchEvent) {
    if (count < 2 || e.touches.length !== 1) return;
    const p = e.touches[0];
    const r = gallery.current?.getBoundingClientRect();
    const inside = Boolean(r && p.clientX >= r.left && p.clientX <= r.right && p.clientY >= r.top && p.clientY <= r.bottom);
    swipe.current = { x: p.clientX, y: p.clientY, axis: null, inside };
    swiped.current = false;
  }
  function onTouchMove(e: React.TouchEvent) {
    const s = swipe.current;
    if (!s?.inside) return;
    const p = e.touches[0];
    const dx = p.clientX - s.x;
    const dy = p.clientY - s.y;
    if (!s.axis && Math.hypot(dx, dy) > 8) s.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y";
    if (s.axis === "x") {
      // keep the strip glued to the finger, with resistance at the ends
      const w = gallery.current?.clientWidth ?? 300;
      setDrag(Math.max(-w, Math.min(w, dx)));
    }
  }
  function onTouchEnd(e: React.TouchEvent) {
    const s = swipe.current;
    swipe.current = null;
    if (!s?.inside || s.axis !== "x") {
      setDrag(0);
      return;
    }
    const dx = e.changedTouches[0].clientX - s.x;
    setDrag(0);
    if (Math.abs(dx) > 40) {
      swiped.current = true;
      go(dx < 0 ? 1 : -1);
    }
  }

  const sizes = isList ? CARD_SIZES_LIST : S ? "(min-width: 1280px) 400px, (min-width: 1024px) 31vw, 48vw" : CARD_SIZES_GRID;
  const mounted = (i: number) => i === index || (near && (i === (index + 1) % count || i === (index - 1 + count) % count));
  const shownDots = Math.min(count, 5);
  const dotStart = Math.min(Math.max(0, index - 2), Math.max(0, count - shownDots));

  return (
    <article
      ref={root}
      className={cn(
        "group/card relative isolate flex flex-col overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-card)] transition-shadow duration-300 hover:shadow-[var(--shadow-glow)] dark:bg-[#0d1518] dark:shadow-[var(--shadow-glow-soft)] dark:hover:shadow-[var(--shadow-glow)]",
        isList && "md:flex-row",
      )}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onClickCapture={(e) => {
        if (swiped.current) {
          e.preventDefault();
          e.stopPropagation();
          swiped.current = false;
        }
      }}
      data-card
      data-card-id={card.id}
    >
      {/* Photo strip */}
      <div ref={gallery} className={cn("relative aspect-[4/3] shrink-0 overflow-hidden overflow-clip bg-[#dfe6e3] dark:bg-[#121d21]", isList && "md:aspect-auto md:min-h-64 md:w-[38%]")} onScroll={pinScroll} data-card-gallery>
        {count ? (
          <div
            className={cn("absolute inset-0 flex", !drag && "transition-transform duration-300 ease-out")}
            style={{ transform: `translateX(calc(${-index * 100}% + ${drag}px))` }}
          >
            {photos.map((p, i) => (
              <div key={p.id} className="relative h-full w-full shrink-0 overflow-hidden" data-card-slide>
                {mounted(i) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoUrl(p, 640)}
                    srcSet={photoSrcSet(p, CARD_WIDTHS)}
                    sizes={sizes}
                    alt={i === 0 ? card.title : ""}
                    width={640}
                    height={480}
                    loading={priority && i === 0 ? "eager" : "lazy"}
                    fetchPriority={priority && i === 0 ? "high" : "auto"}
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-[1.03]"
                    data-card-photo={i}
                  />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="absolute inset-0 grid place-items-center text-sm text-[#5b6b68]">{t("noPhoto")}</div>
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                stop(e);
                go(-1);
              }}
              aria-label={t("prevPhoto")}
              className="absolute top-1/2 left-3 z-20 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover/card:opacity-100 hover:bg-black/70 focus-visible:opacity-100 [@media(hover:hover)]:grid"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                stop(e);
                go(1);
              }}
              aria-label={t("nextPhoto")}
              className="absolute top-1/2 right-3 z-20 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover/card:opacity-100 hover:bg-black/70 focus-visible:opacity-100 [@media(hover:hover)]:grid"
              data-card-next
            >
              <ChevronRight size={20} />
            </button>
            <div className={cn("pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center gap-1.5", S && "max-sm:bottom-2 max-sm:gap-1")} aria-hidden="true">
              {Array.from({ length: shownDots }, (_, k) => dotStart + k).map((i) => (
                <span key={i} className={cn("size-1.5 rounded-full bg-white/60 shadow transition-all", i === index && "w-4 bg-white")} />
              ))}
            </div>
          </>
        )}

        {count > 0 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                stop(e);
                setViewer(index);
              }}
              onPointerEnter={() => void loadLightbox()}
              onTouchStart={() => void loadLightbox()}
              onFocus={() => void loadLightbox()}
              aria-label={t("expand")}
              title={t("expand")}
              className={cn("absolute top-3 right-3 z-20 grid size-9 place-items-center rounded-full bg-black/45 text-white transition-colors hover:bg-[#11693d]", S && "max-sm:top-2 max-sm:right-2 max-sm:size-7 max-sm:[&_svg]:size-3.5")}
              data-card-expand
            >
              <Expand size={17} />
            </button>
            <span className="pointer-events-none absolute right-3 bottom-3 z-20 hidden items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white tabular-nums sm:flex">
              <Camera size={13} /> {index + 1}/{count}
            </span>
          </>
        )}
        {card.typeLabel && (
          <span className={cn("pointer-events-none absolute top-3 left-3 z-20 rounded-full bg-[#11693d] px-2.5 py-1 text-xs font-semibold text-white", S && "max-sm:top-2 max-sm:left-2 max-sm:max-w-[calc(100%-3rem)] max-sm:truncate max-sm:px-2 max-sm:py-0.5 max-sm:text-[11px]")}>
            {card.typeLabel}
          </span>
        )}
      </div>

      {/* Text */}
      <div className={cn("flex flex-1 flex-col p-4 sm:p-5", isList && "md:p-6", S && "max-sm:p-2.5")}>
        {/* Domlivo order: price first, then what it is, then one muted line of where and how big. */}
        <div className="flex items-baseline justify-between gap-3">
          <p className={cn("text-xl font-bold whitespace-nowrap tabular-nums", S && "max-sm:text-base")} data-card-price>
            {card.price}
            {card.isRent && <span className="ml-1 text-sm font-medium max-sm:text-xs text-[#5b6b68] dark:text-[#93a3a0]">{t("perMonth")}</span>}
          </p>
          {card.condition && (
            <p className={cn("min-w-0 truncate text-xs text-[#5b6b68] first-letter:uppercase dark:text-[#93a3a0]", S && "max-sm:hidden")} title={`${t("condition")} ${card.condition}`}>
              {card.condition}
            </p>
          )}
        </div>
        <h3 className={cn("mt-1.5 line-clamp-2 min-h-[2.6em] text-[15px] leading-snug font-medium transition-colors group-hover/card:text-[#16a34a]", S && "max-sm:mt-1 max-sm:text-[13px]")}>
          <Link href={href} onClick={() => rememberCatalogOrigin(card.id)} className="after:absolute after:inset-0 after:z-10 after:content-['']" data-card-link>
            {card.title}
          </Link>
        </h3>

        <ul className={cn("mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-black/5 pt-3 text-sm text-[#33413e] dark:border-white/10 dark:text-[#b8c4c1]", S && "max-sm:mt-2 max-sm:gap-x-2.5 max-sm:gap-y-1 max-sm:pt-2 max-sm:text-xs max-sm:[&_svg]:size-3.5")}>
          {card.cityLabel && (
            <li className={cn("flex min-w-0 items-center gap-1 text-[#5b6b68] dark:text-[#93a3a0]", S && "max-sm:w-full")}>
              <MapPin size={14} className="shrink-0" /> <span className="truncate">{card.cityLabel}</span>
            </li>
          )}
          {card.area && (
            <li className="flex items-center gap-1.5 whitespace-nowrap" title={t("area")}>
              <AreaIcon size={17} className="text-[#16a34a]" /> {card.area} {tf("m2")}
            </li>
          )}
          {card.rooms && (
            <li className="flex min-w-0 items-center gap-1.5" title={t("rooms")}>
              <BedIcon size={17} className="shrink-0 text-[#16a34a]" /> <span className="truncate">{card.rooms}</span>
            </li>
          )}
          {card.bathrooms && (
            <li className={cn("flex items-center gap-1.5 whitespace-nowrap", S && "max-sm:hidden")} title={t("bathrooms")}>
              <BathIcon size={17} className="text-[#16a34a]" /> {card.bathrooms}
            </li>
          )}
        </ul>

        {isList && card.excerpt && <p className="mt-3 hidden text-sm leading-relaxed text-[#33413e] md:line-clamp-4 dark:text-[#b8c4c1]">{card.excerpt}</p>}
      </div>

      {viewer !== null && <Lightbox photos={photos} start={viewer} title={card.title} onClose={() => setViewer(null)} />}
    </article>
  );
}

/**
 * The scaled hover photo must stay inside its own slide: without the per-slide
 * clip the next photo, scaled too, pokes into the right edge. Focus,
 * scrollIntoView and find-in-page can also scroll the clipped frame and leave
 * the strip between two photos; overflow-clip forbids it, this snaps it back.
 */
function pinScroll(e: React.UIEvent<HTMLElement>) {
  const el = e.currentTarget;
  if (el.scrollLeft !== 0) el.scrollLeft = 0;
  if (el.scrollTop !== 0) el.scrollTop = 0;
}

export const PropertyCard = memo(PropertyCardImpl);
