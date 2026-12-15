"use client";

import { useTranslations } from "next-intl";
import type { CardData } from "@/lib/catalog/view";
import { activeFilterCount, EMPTY_FILTERS } from "@/lib/catalog/filters";
import { cn } from "@/lib/cn";
import { useCatalog } from "./CatalogProvider";
import { PropertyCard } from "./PropertyCard";

export function Results({ cards }: { cards: CardData[] }) {
  const t = useTranslations("filters");
  const { filters, pending, apply } = useCatalog();
  const list = filters.view === "list";

  if (!cards.length) {
    return (
      <div className="tile mt-6 flex flex-col items-center gap-4 px-6 py-14 text-center">
        <p className="max-w-md text-[#33413e] dark:text-[#cfd8d5]">{t("empty")}</p>
        {activeFilterCount(filters) > 0 && (
          <button type="button" className="btn btn-primary" onClick={() => apply({ ...EMPTY_FILTERS, sort: filters.sort, perPage: filters.perPage, view: filters.view })}>
            {t("reset")}
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "mt-4 grid gap-4 transition-opacity duration-200 lg:gap-5",
        list ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-1" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
        pending && "opacity-60",
      )}
      aria-busy={pending}
      data-results
    >
      {cards.map((c, i) => (
        <PropertyCard key={c.id} card={c} view={list ? "list" : "grid"} priority={i < 2} />
      ))}
    </div>
  );
}
