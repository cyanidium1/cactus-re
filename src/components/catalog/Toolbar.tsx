"use client";

import { useTranslations } from "next-intl";
import { PER_PAGE_OPTIONS, SORT_KEYS, type PerPage, type SortKey } from "@/lib/catalog/filters";
import { GridIcon, ListIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { useCatalog } from "./CatalogProvider";
import { Listbox } from "./Listbox";

const SORT_LABEL: Record<SortKey, string> = {
  new: "sortNew",
  "price-asc": "sortPriceAsc",
  "price-desc": "sortPriceDesc",
  "area-desc": "sortArea",
};

export function Toolbar({ total }: { total: number }) {
  const t = useTranslations("filters");
  const { filters, apply } = useCatalog();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[15px] font-semibold" aria-live="polite" data-results-count>
        {t("found", { count: total })}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Listbox
          inlineLabel
          align="right"
          label={t("sort")}
          value={filters.sort}
          options={SORT_KEYS.map((k) => ({ value: k, label: t(SORT_LABEL[k]) }))}
          onChange={(v) => apply({ ...filters, sort: v as SortKey })}
          buttonClassName="min-h-10 text-[15px]"
          className="w-auto"
        />
        <div className="flex items-center gap-1" role="group" aria-label={t("perPage")}>
          <span className="mr-1 text-sm text-[#5b6b68] dark:text-[#93a3a0]">{t("perPage")}</span>
          {PER_PAGE_OPTIONS.map((n) => (
            <button key={n} type="button" className="chip min-h-10 px-3" aria-pressed={filters.perPage === n} onClick={() => apply({ ...filters, perPage: n as PerPage })}>
              {n}
            </button>
          ))}
        </div>
        <div className="hidden rounded-xl border border-[#d5dedb] p-1 md:flex dark:border-[#1f2d31]" role="group">
          {(["grid", "list"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={filters.view === v}
              aria-label={t(v)}
              title={t(v)}
              onClick={() => apply({ ...filters, view: v }, { keepPage: true })}
              className={cn("grid size-8 place-items-center rounded-lg transition-colors", filters.view === v ? "bg-[#11693d] text-white" : "hover:bg-[#11693d]/10")}
            >
              {v === "grid" ? <GridIcon size={17} /> : <ListIcon size={17} />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
