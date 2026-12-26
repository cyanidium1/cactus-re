"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { CARD_SIZES_GRID, CARD_WIDTHS, FULL_WIDTHS, photoSrcSet, photoUrl, type Photo } from "@/lib/images";
import { ChevronLeft, ChevronRight, XIcon } from "@/components/ui/icons";
import { useBodyLock } from "@/components/ui/useBodyLock";
import { Messengers } from "@/components/layout/Messengers";
import { listingText } from "@/lib/messenger";
import { cn } from "@/lib/cn";

type Props = {
  photos: Photo[];
  start: number;
  title: string;
  onClose: () => void;
  /** optional CTA under the photo (e.g. "Оставить заявку") */
  action?: React.ReactNode;
  /** listing these photos belong to: adds WhatsApp / Telegram next to the CTA (`pageURL` when not on its page) */
  chat?: { about: string; pageURL?: string };
};

const ZOOM = 2.4;

/**
 * Full-screen photo viewer: opaque black ground above the header, arrows/keys/swipe,
 * thumbnails, double-tap or double-click to zoom and drag to look around.
 * Phone "Back" closes it instead of leaving the page.
 */
export default function Lightbox({ photos, start, title, onClose, action, chat }: Props) {
  const t = useTranslations("lightbox");
  const [index, setIndex] = useState(start);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState(0);
  const thumbs = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; t: number; axis: "x" | "y" | null; panX: number; panY: number } | null>(null);
  const lastTap = useRef(0);
  const closedByPop = useRef(false);
  useBodyLock(true);

  const count = photos.length;
  const go = useCallback(
    (d: number) => {
      setZoom(null);
      setPan({ x: 0, y: 0 });
      setIndex((i) => (i + d + count) % count);
    },
    [count],
  );

  // History entry so Android/iOS Back closes the viewer.
  useEffect(() => {
    window.history.pushState({ ...(window.history.state ?? {}), __lightbox: true }, "");
    const onPop = () => {
      closedByPop.current = true;
      onClose();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      if (!closedByPop.current && window.history.state?.__lightbox) window.history.back();
    };
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // a form opened from the viewer ("Оставить заявку") owns the keyboard: Esc closes it, not the photos
      if (document.querySelector("[data-modal-open]")) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  useEffect(() => {
    thumbs.current?.querySelector<HTMLElement>(`[data-thumb="${index}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [index]);

  function toggleZoom(clientX: number, clientY: number, el: HTMLElement) {
    if (zoom) {
      setZoom(null);
      setPan({ x: 0, y: 0 });
      return;
    }
    const r = el.getBoundingClientRect();
    setZoom({ x: ((clientX - r.left) / r.width) * 100, y: ((clientY - r.top) / r.height) * 100 });
  }

  function onTouchStart(e: React.TouchEvent) {
    if (e.touches.length !== 1) return;
    const p = e.touches[0];
    touch.current = { x: p.clientX, y: p.clientY, t: Date.now(), axis: null, panX: pan.x, panY: pan.y };
  }
  function onTouchMove(e: React.TouchEvent) {
    const s = touch.current;
    if (!s || e.touches.length !== 1) return;
    const p = e.touches[0];
    const dx = p.clientX - s.x;
    const dy = p.clientY - s.y;
    if (zoom) {
      setPan({ x: s.panX + dx, y: s.panY + dy });
      return;
    }
    if (!s.axis && Math.hypot(dx, dy) > 8) s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (s.axis === "x") setDrag(dx);
  }
  function onTouchEnd(e: React.TouchEvent) {
    const s = touch.current;
    touch.current = null;
    if (!s) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - s.x;
    const dy = p.clientY - s.y;
    setDrag(0);
    if (zoom) return;
    if (s.axis === "x" && Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    else if (s.axis === "y" && dy > 120) onClose();
    else if (!s.axis && Date.now() - s.t < 250) {
      const now = Date.now();
      if (now - lastTap.current < 300) toggleZoom(p.clientX, p.clientY, e.currentTarget as HTMLElement);
      lastTap.current = now;
    }
  }

  // Mouse drag to pan when zoomed
  const mouse = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const photo = photos[index];
  if (typeof document === "undefined" || !photo) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label={title} data-lightbox data-place="viewer">
      <div className="flex h-14 shrink-0 items-center gap-3 px-3 sm:px-5" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <span className="shrink-0 text-sm font-medium tabular-nums opacity-80" data-lightbox-counter>
          {index + 1} / {count}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm opacity-70">{title}</span>
        <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" data-lightbox-close>
          <XIcon size={22} />
        </button>
      </div>

      <div
        className="relative min-h-0 flex-1 touch-none overflow-hidden select-none"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onDoubleClick={(e) => toggleZoom(e.clientX, e.clientY, e.currentTarget)}
        onMouseDown={(e) => {
          if (zoom) mouse.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
        }}
        onMouseMove={(e) => {
          if (zoom && mouse.current) setPan({ x: mouse.current.panX + e.clientX - mouse.current.x, y: mouse.current.panY + e.clientY - mouse.current.y });
        }}
        onMouseUp={() => (mouse.current = null)}
        onMouseLeave={() => (mouse.current = null)}
        style={{ cursor: zoom ? "grab" : "zoom-in" }}
      >
        {/* the card-size copy is usually cached already: show it at once, the sharp one paints over it */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!zoom && <img key={`ph-${photo.id}`} src={photoUrl(photo, 640)} srcSet={photoSrcSet(photo, CARD_WIDTHS)} sizes={CARD_SIZES_GRID} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 m-auto h-full w-full object-contain" style={{ transform: `translateX(${drag}px)` }} />}
        {/* current photo plus neighbours (preloaded, hidden) */}
        {photos.map((p, i) => {
          const near = i === index || i === (index + 1) % count || i === (index - 1 + count) % count || i === (index + 2) % count;
          if (!near) return null;
          const current = i === index;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p.id}
              src={photoUrl(p, 1440, 80)}
              srcSet={photoSrcSet(p, FULL_WIDTHS, 80)}
              sizes="100vw"
              alt={current ? `${title} — ${i + 1}` : ""}
              draggable={false}
              decoding="async"
              className={cn("absolute inset-0 m-auto h-full w-full object-contain", current ? "visible" : "invisible", !drag && "transition-transform duration-200")}
              style={
                current
                  ? zoom
                    ? { transform: `translate(${pan.x}px, ${pan.y}px) scale(${ZOOM})`, transformOrigin: `${zoom.x}% ${zoom.y}%` }
                    : { transform: `translateX(${drag}px)` }
                  : undefined
              }
            />
          );
        })}

        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label={t("prev")} className="absolute top-1/2 left-2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/25 sm:grid sm:left-5">
              <ChevronLeft size={26} />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={t("next")} className="absolute top-1/2 right-2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/25 sm:grid sm:right-5" data-lightbox-next>
              <ChevronRight size={26} />
            </button>
          </>
        )}
      </div>

      <div className="shrink-0 pt-2" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        {action && (
          // white icons: the viewer is black in both themes
          <div className="flex items-center justify-center gap-2 px-4 pb-3">
            {action}
            {chat && <Messengers variant="icons" text={listingText(chat.about, chat.pageURL)} iconClassName="size-11 border-white/25 text-white hover:border-white dark:text-white" />}
          </div>
        )}
        {count > 1 && (
          <div ref={thumbs} className="no-scrollbar flex gap-2 overflow-x-auto px-3 sm:justify-center sm:px-5" aria-label={t("thumbnails")}>
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                data-thumb={i}
                onClick={() => {
                  setZoom(null);
                  setPan({ x: 0, y: 0 });
                  setIndex(i);
                }}
                aria-label={`${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={cn("h-14 w-20 shrink-0 overflow-hidden rounded-lg ring-2 transition", i === index ? "opacity-100 ring-[#22c55e]" : "opacity-50 ring-transparent hover:opacity-90")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl(p, 160, 60)} alt="" loading={count > 30 ? "lazy" : "eager"} decoding="async" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
