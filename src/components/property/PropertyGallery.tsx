"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { CARD_WIDTHS, FULL_WIDTHS, photoSrcSet, photoUrl, type Photo } from "@/lib/images";
import { Camera, ChevronLeft, ChevronRight, Expand } from "@/components/ui/icons";
import { RequestButton } from "@/components/layout/ActionButtons";

const loadLightbox = () => import("@/components/catalog/Lightbox");
const Lightbox = dynamic(loadLightbox, { ssr: false });

/** Desktop: one big photo + four tiles. Phone: swipeable strip with a counter. Any photo opens full screen. */
export function PropertyGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const t = useTranslations("property");
  const tc = useTranslations("card");
  const [open, setOpen] = useState<number | null>(null);
  const [current, setCurrent] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  if (!photos.length) return null;
  const tiles = photos.slice(1, 5);
  const preload = () => void loadLightbox();

  return (
    <div onPointerEnter={preload} onTouchStart={preload}>
      {/* Phone / tablet portrait */}
      <div className="relative overflow-hidden rounded-[1.25rem] md:hidden">
        <div
          ref={strip}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
          onScroll={(e) => {
            const el = e.currentTarget;
            setCurrent(Math.round(el.scrollLeft / el.clientWidth));
          }}
          data-gallery-strip
        >
          {photos.map((p, i) => (
            <button key={p.id} type="button" className="relative aspect-[4/3] w-full shrink-0 snap-center bg-[#1b1f21]" onClick={() => setOpen(i)} aria-label={`${tc("expand")} ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(p, 800)}
                srcSet={photoSrcSet(p, CARD_WIDTHS)}
                sizes="100vw"
                alt={i === 0 ? title : ""}
                // the next photos are off to the side, where lazy loading would wait: fetch the first few now
                loading={i <= Math.min(current + 2, photos.length) ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
        {photos.length > 1 && (
          <>
            {/* no hover on a phone: the arrows are always there */}
            {([-1, 1] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-label={d < 0 ? tc("prevPhoto") : tc("nextPhoto")}
                onClick={() => {
                  const el = strip.current;
                  if (!el) return;
                  const next = (current + d + photos.length) % photos.length;
                  el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
                }}
                className={`absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white active:bg-black/70 ${d < 0 ? "left-3" : "right-3"}`}
                data-gallery-arrow={d}
              >
                {d < 0 ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
              </button>
            ))}
            <div className="pointer-events-none absolute inset-x-0 bottom-3.5 flex justify-center gap-1.5" aria-hidden="true">
              {Array.from({ length: Math.min(photos.length, 5) }, (_, k) => Math.min(Math.max(0, current - 2), Math.max(0, photos.length - 5)) + k).map((i) => (
                <span key={i} className={`size-1.5 rounded-full bg-white/60 shadow transition-all ${i === current ? "w-4 bg-white" : ""}`} />
              ))}
            </div>
          </>
        )}
        <span className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
          <Camera size={14} /> {current + 1} / {photos.length}
        </span>
      </div>

      {/* Desktop */}
      <div className="hidden h-[30rem] gap-2 overflow-hidden rounded-2xl md:grid md:grid-cols-4 md:grid-rows-2 lg:h-[34rem]">
        <button type="button" onClick={() => setOpen(0)} className={`group relative overflow-hidden bg-[#1b1f21] ${tiles.length ? "col-span-2 row-span-2" : "col-span-4 row-span-2"}`} aria-label={tc("expand")} data-gallery-main>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl(photos[0], 1080)}
            srcSet={photoSrcSet(photos[0], [640, 828, 1080, 1440])}
            sizes="(min-width: 1280px) 620px, 50vw"
            alt={title}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>
        {tiles.map((p, k) => {
          const i = k + 1;
          const last = k === tiles.length - 1 && photos.length > 5;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setOpen(i)}
              className={`group relative overflow-hidden bg-[#1b1f21] ${tiles.length === 1 ? "col-span-2 row-span-2" : tiles.length === 2 ? "col-span-2" : tiles.length === 3 && k === 2 ? "col-span-2" : ""}`}
              aria-label={`${tc("expand")} ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(p, 640)} srcSet={photoSrcSet(p, [360, 480, 640])} sizes="25vw" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              {last && (
                <span className="absolute inset-0 grid place-items-center bg-black/45 text-white">
                  <span className="flex items-center gap-2 text-[15px] font-semibold">
                    <Expand size={18} /> {t("allPhotos", { count: photos.length })}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {open !== null && (
        <Lightbox
          photos={photos}
          start={open}
          title={title}
          onClose={() => setOpen(null)}
          chat={{ about: title }}
          action={<RequestButton context="property" about={title} className="btn btn-primary" label={t("btnSubmitReq")} onDone={() => setOpen(null)} data-lightbox-request />}
        />
      )}
    </div>
  );
}

// keep FULL_WIDTHS referenced for the lightbox chunk split
void FULL_WIDTHS;
