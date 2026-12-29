"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CardData } from "@/lib/catalog/view";
import { CARD_SIZES_GRID, CARD_SIZES_LIST, CARD_WIDTHS, photoSrcSet, photoUrl } from "@/lib/images";
import { AreaIcon, BathIcon, BedIcon, Camera, ChatIcon, ChevronLeft, ChevronRight, Expand, MapPin } from "@/components/ui/icons";
import { FavoriteButton } from "./FavoriteButton";
import { ShareButton } from "./ShareButton";
import { RequestButton } from "@/components/layout/ActionButtons";
import { Messengers } from "@/components/layout/Messengers";
import { SITE_URL } from "@/lib/contacts";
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
  const [engaged, setEngaged] = useState(false);
  useEffect(() => {
    if (index > 0) setEngaged(true);
  }, [index]);
  const photos = card.photos;
  const count = photos.length;
  const href = `/property/${card.id}`;
  const locale = useLocale();
  const pageURL = locale === "en" ? `/en${href}` : href;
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
    // touches in a form or the viewer opened from this card reach it through the React tree (portals): ignore them.
    // The card's link overlay lies over the photo, so the target is usually that link: judge by position.
    const own = Boolean(root.current?.contains(e.target as Node));
    const inside = own && Boolean(r && p.clientX >= r.left && p.clientX <= r.right && p.clientY >= r.top && p.clientY <= r.bottom);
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

  // Mouse / pen drag on the photo (touch has its own handlers above)
  const mouse = useRef<{ x: number; y: number; id: number; axis: "x" | "y" | null } | null>(null);
  function insidePhoto(x: number, y: number) {
    const r = gallery.current?.getBoundingClientRect();
    return Boolean(r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
  }
  function onPointerDown(e: React.PointerEvent) {
    if (e.pointerType === "touch" || e.button !== 0 || count < 2) return;
    if (!root.current?.contains(e.target as Node) || !insidePhoto(e.clientX, e.clientY)) return;
    if ((e.target as HTMLElement).closest("button")) return; // arrows, heart, expand
    mouse.current = { x: e.clientX, y: e.clientY, id: e.pointerId, axis: null };
    swiped.current = false;
  }
  function onPointerMove(e: React.PointerEvent) {
    const s = mouse.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.axis && Math.hypot(dx, dy) > 6) {
      s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (s.axis === "x") root.current?.setPointerCapture(e.pointerId);
    }
    if (s.axis === "x") {
      const w = gallery.current?.clientWidth ?? 300;
      setDrag(Math.max(-w, Math.min(w, dx)));
    }
  }
  function onPointerUp(e: React.PointerEvent) {
    const s = mouse.current;
    mouse.current = null;
    if (!s || s.id !== e.pointerId) return;
    setDrag(0);
    if (s.axis !== "x") return;
    const dx = e.clientX - s.x;
    // any horizontal drag is a gesture, not a click on the listing
    swiped.current = true;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  }
  // Trackpad two-finger swipe (horizontal wheel): one photo per gesture
  const wheel = useRef({ sum: 0, until: 0 });
  function onWheel(e: React.WheelEvent) {
    if (count < 2 || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !insidePhoto(e.clientX, e.clientY)) return;
    const w = wheel.current;
    const now = Date.now();
    if (now < w.until) return;
    w.sum += e.deltaX;
    if (Math.abs(w.sum) > 40) {
      go(w.sum > 0 ? 1 : -1);
      w.sum = 0;
      w.until = now + 450;
    }
  }

  const sizes = isList ? CARD_SIZES_LIST : S ? "(min-width: 1280px) 400px, (min-width: 1024px) 31vw, 48vw" : CARD_SIZES_GRID;
  // Photos ahead are fetched before they are needed: on screen, the next two and the previous one;
  // once the visitor starts turning photos (or points at the card), two more ahead.
  const ahead = engaged ? 4 : 2;
  const mounted = (i: number) => {
    if (i === index) return true;
    if (!near) return false;
    const fwd = (i - index + count) % count;
    return fwd <= ahead || fwd === count - 1;
  };
  const shownDots = Math.min(count, 5);
  const dotStart = Math.min(Math.max(0, index - 2), Math.max(0, count - shownDots));

  return (
    <article
      ref={root}
      className={cn(
        "group/card relative isolate flex flex-col overflow-hidden rounded-[1.5rem] bg-white p-2 shadow-[0_1px_2px_rgb(15_23_42/0.05)] transition-shadow duration-300 hover:shadow-[var(--shadow-glow)] dark:bg-[#111415] dark:shadow-none dark:hover:shadow-[var(--shadow-glow)]",
        isList && "md:flex-row md:gap-2",
        S && "max-sm:rounded-[1.1rem] max-sm:p-1.5",
      )}
      onPointerEnter={() => setEngaged(true)}
      onTouchStart={(e) => {
        setEngaged(true);
        onTouchStart(e);
      }}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        mouse.current = null;
        setDrag(0);
      }}
      onDragStart={(e) => {
        // the browser's own image/link drag would steal the swipe
        if (insidePhoto(e.clientX, e.clientY)) e.preventDefault();
      }}
      onClickCapture={(e) => {
        if (swiped.current && root.current?.contains(e.target as Node)) {
          e.preventDefault();
          e.stopPropagation();
          swiped.current = false;
        }
      }}
      data-card
      data-place="card"
      data-card-id={card.id}
    >
      {/* Photo strip */}
      <div ref={gallery} className={cn("relative aspect-[4/3] shrink-0 overflow-hidden overflow-clip rounded-[1.1rem] bg-[#dfe6e3] dark:bg-[#1b1f21]", isList && "md:aspect-auto md:min-h-64 md:w-[38%]", S && "max-sm:rounded-[0.8rem]", count > 1 && "overscroll-x-none")} onScroll={pinScroll} data-card-gallery>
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
                    loading={i === 0 ? (priority ? "eager" : "lazy") : "eager"}
                    fetchPriority={priority && i === 0 ? "high" : "auto"}
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-cover text-transparent transition-transform duration-500 group-hover/card:scale-[1.03]"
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
              className={cn("absolute top-1/2 left-3 z-20 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white transition-opacity hover:bg-black/70 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100", S && "max-sm:left-1.5 max-sm:size-7")}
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
              className={cn("absolute top-1/2 right-3 z-20 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white transition-opacity hover:bg-black/70 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100", S && "max-sm:right-1.5 max-sm:size-7")}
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

        <FavoriteButton
          id={card.id}
          className={cn("absolute top-3 right-3 z-20 size-9 bg-black/45 text-white hover:bg-black/70", S && "max-sm:top-2 max-sm:right-2 max-sm:size-7 max-sm:[&_svg]:size-3.5")}
        />
        {/* two compact columns on phones: no room in the contact row, so it sits on the photo */}
        {S && <ShareButton id={card.id} title={card.title} url={SITE_URL + pageURL} size={14} className="absolute top-2 left-2 z-20 size-7 bg-black/45 text-white hover:bg-black/70 sm:hidden" />}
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
              className={cn("absolute top-14 right-3 z-20 grid size-9 place-items-center rounded-full bg-black/45 text-white transition-colors hover:bg-[#11693d]", S && "max-sm:top-auto max-sm:bottom-2 max-sm:right-2 max-sm:size-7 max-sm:[&_svg]:size-3.5")}
              data-card-expand
            >
              <Expand size={17} />
            </button>
            {count > 1 && (
              <span className={cn("pointer-events-none absolute right-3 bottom-3 z-20 hidden items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white tabular-nums sm:flex", S && "max-sm:hidden")}>
                <Camera size={13} /> {index + 1}/{count}
              </span>
            )}
          </>
        )}
      </div>

      {/* Text, in Domlivo's order: where + what, the title, the price, then the facts as small pills */}
      <div className={cn("flex flex-1 flex-col px-2.5 pt-3.5 pb-2.5 sm:px-3", isList && "md:justify-center md:px-5 md:py-4", S && "max-sm:px-1 max-sm:pt-2 max-sm:pb-1")}>
        <div className="flex min-w-0 items-center justify-between gap-2 text-sm">
          {card.cityLabel ? (
            <p className={cn("flex min-w-0 items-center gap-1 font-medium text-[#33413e] dark:text-[#cfd8d5]", S && "max-sm:text-xs")}>
              <MapPin size={15} className="shrink-0 text-[#16a34a]" /> <span className="truncate">{card.cityLabel}</span>
            </p>
          ) : (
            <span />
          )}
          {card.typeLabel && (
            <span className={cn("shrink-0 rounded-full bg-black/[0.05] px-2.5 py-0.5 text-xs font-medium text-[#33413e] dark:bg-white/[0.08] dark:text-[#cfd8d5]", S && "max-sm:hidden")} data-card-type>
              {card.typeLabel}
            </span>
          )}
        </div>
        <h3 className={cn("mt-2 line-clamp-2 min-h-[2.6em] text-[15px] leading-snug font-semibold transition-colors group-hover/card:text-[#22c55e] sm:text-base", S && "max-sm:mt-1 max-sm:text-[13px] max-sm:font-medium")}>
          <Link href={href} onClick={() => rememberCatalogOrigin(card.id)} className="after:absolute after:inset-0 after:z-10 after:content-['']" data-card-link>
            {card.title}
          </Link>
        </h3>
        <p className={cn("mt-2 text-[1.35rem] leading-tight font-bold whitespace-nowrap tabular-nums", S && "max-sm:mt-1 max-sm:text-base")} data-card-price>
          {card.price}
          {card.isRent && <span className="ml-1 text-sm font-medium text-[#5b6b68] max-sm:text-xs dark:text-[#93a3a0]">{t("perMonth")}</span>}
        </p>
        {(card.ppm || card.condition) && (
          <p className={cn("mt-1 truncate text-[13px] text-[#5b6b68] dark:text-[#93a3a0]", S && "max-sm:hidden")} data-card-sub>
            {card.ppm && <span className="tabular-nums">{card.ppm}</span>}
            {card.ppm && card.condition && <span aria-hidden="true"> · </span>}
            {card.condition && <span title={`${t("condition")} ${card.condition}`}>{card.condition}</span>}
          </p>
        )}

        <ul className={cn("mt-auto flex flex-wrap gap-1.5 pt-3 text-[13px] text-[#33413e] dark:text-[#cfd8d5]", S && "max-sm:gap-1 max-sm:pt-1.5 max-sm:text-[11px]")}>
          {card.area && (
            <li className={cn("flex items-center gap-1.5 rounded-full bg-black/[0.05] px-2.5 py-1 whitespace-nowrap dark:bg-white/[0.07]", S && "max-sm:gap-1 max-sm:px-1.5 max-sm:py-0.5")} title={t("area")}>
              <AreaIcon size={15} className="shrink-0 text-[#22c55e]" /> {card.area} {tf("m2")}
            </li>
          )}
          {card.rooms && (
            <li className={cn("flex min-w-0 items-center gap-1.5 rounded-full bg-black/[0.05] px-2.5 py-1 dark:bg-white/[0.07]", S && "max-sm:gap-1 max-sm:px-1.5 max-sm:py-0.5")} title={t("rooms")}>
              <BedIcon size={15} className="shrink-0 text-[#22c55e]" /> <span className="truncate">{card.rooms}</span>
            </li>
          )}
          {card.bathrooms && (
            <li className={cn("flex items-center gap-1.5 rounded-full bg-black/[0.05] px-2.5 py-1 whitespace-nowrap dark:bg-white/[0.07]", S && "max-sm:hidden")} title={t("bathrooms")}>
              <BathIcon size={15} className="shrink-0 text-[#22c55e]" /> {card.bathrooms}
            </li>
          )}
        </ul>

        {/* One row: the request form, share, WhatsApp, Telegram */}
        <div className={cn("relative z-20 mt-3 flex items-center gap-2", isList && "md:self-start", S && "max-sm:mt-2 max-sm:gap-1")}>
        <RequestButton
          context="property"
          pageURL={pageURL}
          about={card.title}
          ariaLabel={t("contact")}
          className={cn(
            "inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-full border border-[#11693d]/40 text-sm font-semibold text-[#11693d] transition-colors hover:bg-[#11693d] hover:text-white dark:border-[#22c55e]/35 dark:text-[#4ade80] dark:hover:bg-[#16a34a] dark:hover:text-white",
            isList && "md:flex-none md:px-5",
            S && "max-sm:h-8 max-sm:text-[11px]",
          )}
          data-card-contact
        >
          <ChatIcon size={16} className={cn("shrink-0", S && "max-sm:hidden")} /> {t("contact")}
        </RequestButton>
        <ShareButton
          id={card.id}
          title={card.title}
          url={SITE_URL + pageURL}
          className={cn("size-10 border border-black/10 hover:border-[#16a34a] dark:border-white/15", S && "max-sm:hidden")}
        />
        <Messengers
          variant="icons"
          text={`${card.title}\n${SITE_URL}${pageURL}`}
          className={cn(S && "max-sm:gap-1")}
          iconClassName={cn(S && "max-sm:size-8 max-sm:[&_svg]:size-4")}
        />
        </div>

        {isList && card.excerpt && <p className="mt-3 hidden text-sm leading-relaxed text-[#33413e] md:line-clamp-3 dark:text-[#b8c4c1]">{card.excerpt}</p>}
      </div>

      {viewer !== null && (
        <Lightbox
          photos={photos}
          start={viewer}
          title={card.title}
          onClose={() => setViewer(null)}
          chat={{ about: card.title, pageURL }}
          action={<RequestButton context="property" pageURL={pageURL} about={card.title} className="btn btn-primary" label={t("request")} onDone={() => setViewer(null)} data-lightbox-request />}
        />
      )}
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
