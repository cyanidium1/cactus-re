"use client";

import { useEffect } from "react";
import { flushTracked, GA_ID, trackContactLink, YM_ID } from "@/lib/analytics";

function start() {
  // Google Analytics (same property as the old site)
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID);
  const ga = document.createElement("script");
  ga.async = true;
  ga.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(ga);

  // Yandex Metrika (same counter and options as the old site)
  const ym = function (...args: unknown[]) {
    (ym.a = ym.a || []).push(args);
  } as NonNullable<Window["ym"]>;
  ym.l = Date.now();
  window.ym = window.ym || ym;
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = `https://mc.yandex.ru/metrika/tag.js?id=${YM_ID}`;
  document.head.appendChild(tag);
  window.ym(YM_ID, "init", { ssr: true, webvisor: true, clickmap: true, ecommerce: "dataLayer", accurateTrackBounce: true, trackLinks: true });
  flushTracked();
}

/**
 * Counters load on the visitor's first scroll/tap/key or after 8 s, whichever comes first,
 * so ~0.5 s of their script work no longer delays the first interaction on phones.
 */
export function Analytics() {
  // One listener for every WhatsApp / Telegram / phone / email link on the site, today's and future ones
  useEffect(() => {
    window.addEventListener("click", trackContactLink, true);
    window.addEventListener("auxclick", trackContactLink, true);
    return () => {
      window.removeEventListener("click", trackContactLink, true);
      window.removeEventListener("auxclick", trackContactLink, true);
    };
  }, []);
  useEffect(() => {
    let done = false;
    const events = ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"] as const;
    const go = () => {
      if (done) return;
      done = true;
      for (const e of events) window.removeEventListener(e, go);
      window.clearTimeout(timer);
      start();
    };
    for (const e of events) window.addEventListener(e, go, { passive: true, once: true });
    const timer = window.setTimeout(go, 8000);
    return () => {
      for (const e of events) window.removeEventListener(e, go);
      window.clearTimeout(timer);
    };
  }, []);
  return null;
}
