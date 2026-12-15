"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { CARD_WIDTHS, FULL_WIDTHS, photoSrcSet, photoUrl, type Photo } from "@/lib/images";
import { Camera, Expand } from "@/components/ui/icons";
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
      <div className="relative -mx-4 sm:mx-0 md:hidden" data-bleed>
        <div
          ref={strip}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto sm:rounded-2xl"
          onScroll={(e) => {
            const el = e.currentTarget;
            setCurrent(Math.round(el.scrollLeft / el.clientWidth));
          }}
          data-gallery-strip
        >
          {photos.map((p, i) => (
            <button key={p.id} type="button" className="relative aspect-[4/3] w-full shrink-0 snap-center bg-[#121d21]" onClick={() => setOpen(i)} aria-label={`${tc("expand")} ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(p, 800)}
                srcSet={photoSrcSet(p, CARD_WIDTHS)}
                sizes="100vw"
                alt={i === 0 ? title : ""}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
        <span className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
          <Camera size={14} /> {current + 1} / {photos.length}
        </span>
      </div>

      {/* Desktop */}
      <div className="hidden h-[30rem] gap-2 overflow-hidden rounded-2xl md:grid md:grid-cols-4 md:grid-rows-2 lg:h-[34rem]">
        <button type="button" onClick={() => setOpen(0)} className={`group relative overflow-hidden bg-[#121d21] ${tiles.length ? "col-span-2 row-span-2" : "col-span-4 row-span-2"}`} aria-label={tc("expand")} data-gallery-main>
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
              className={`group relative overflow-hidden bg-[#121d21] ${tiles.length === 1 ? "col-span-2 row-span-2" : tiles.length === 2 ? "col-span-2" : tiles.length === 3 && k === 2 ? "col-span-2" : ""}`}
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
          action={<RequestButton context="property" className="btn btn-primary" label={t("btnSubmitReq")} />}
        />
      )}
    </div>
  );
}

// keep FULL_WIDTHS referenced for the lightbox chunk split
void FULL_WIDTHS;
