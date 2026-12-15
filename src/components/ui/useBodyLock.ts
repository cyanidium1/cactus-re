"use client";
import { useEffect } from "react";

let locks = 0;

/** Locks page scroll while a modal/sheet/lightbox is open (nest-safe, keeps the scrollbar gap). */
export function useBodyLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    if (locks++ === 0) {
      const gap = window.innerWidth - html.clientWidth;
      html.style.overflow = "hidden";
      if (gap > 0) html.style.paddingRight = `${gap}px`;
    }
    return () => {
      if (--locks === 0) {
        html.style.overflow = "";
        html.style.paddingRight = "";
      }
    };
  }, [active]);
}
