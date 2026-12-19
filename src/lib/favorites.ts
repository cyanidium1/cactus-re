"use client";

import { useSyncExternalStore } from "react";

/** Saved listings live in this browser only (no account): a list of Sanity ids in localStorage. */
export const FAVORITES_KEY = "cactus-favorites";
const EVENT = "cactus-favorites";
const NONE: string[] = [];
let cachedRaw: string | null | undefined;
let cachedList: string[] = NONE;

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(FAVORITES_KEY);
  } catch {
    return NONE;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const v = JSON.parse(raw ?? "[]");
      cachedList = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 300) : NONE;
    } catch {
      cachedList = NONE;
    }
  }
  return cachedList;
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  // another tab saved or removed a listing
  const onStorage = (e: StorageEvent) => e.key === FAVORITES_KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** The saved ids; the same array until the list changes, empty on the server. */
export function useFavorites(): string[] {
  return useSyncExternalStore(subscribe, read, () => NONE);
}

export function toggleFavorite(id: string): boolean {
  const list = read();
  const on = !list.includes(id);
  const next = on ? [id, ...list] : list.filter((x) => x !== id);
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    /* private mode or full storage: nothing to keep */
  }
  window.dispatchEvent(new Event(EVENT));
  return on;
}
