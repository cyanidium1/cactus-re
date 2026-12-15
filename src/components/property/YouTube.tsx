"use client";

import { useState } from "react";
import { Play } from "@/components/ui/icons";

/** Poster first; the heavy YouTube player loads only after a tap. */
export function YouTube({ id, title, label }: { id: string; title: string; label: string }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
      {play ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlay(true)} className="group absolute inset-0" aria-label={label}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover opacity-85 transition-opacity group-hover:opacity-100" />
          <span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-[#11693d] text-white shadow-[var(--shadow-glow)] transition-transform group-hover:scale-105">
            <Play size={26} />
          </span>
        </button>
      )}
    </div>
  );
}
