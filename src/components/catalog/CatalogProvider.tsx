"use client";

import { createContext, useCallback, useContext, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { filtersToQuery, type Filters } from "@/lib/catalog/filters";

type Ctx = {
  filters: Filters;
  pending: boolean;
  /** Push a new filter state into the URL (results re-render on the server). */
  apply: (next: Filters, opts?: { scrollToResults?: boolean; keepPage?: boolean }) => void;
};

const CatalogContext = createContext<Ctx | null>(null);

export function scrollToResults(behavior: ScrollBehavior = "smooth") {
  const el = document.getElementById("results");
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 80;
  if (Math.abs(window.scrollY - top) > 40) window.scrollTo({ top, behavior });
}

export function CatalogProvider({ filters, children }: { filters: Filters; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const apply = useCallback<Ctx["apply"]>(
    (next, opts) => {
      const target = opts?.keepPage ? next : { ...next, page: 1 };
      const href = `/${filtersToQuery(target)}`;
      if (opts?.scrollToResults) scrollToResults();
      startTransition(() => {
        router.push(href, { scroll: false });
      });
    },
    [router],
  );

  return <CatalogContext.Provider value={{ filters, pending, apply }}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog outside CatalogProvider");
  return ctx;
}
