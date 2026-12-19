"use client";

import { useTranslations } from "next-intl";
import { SORT_KEYS, type SortKey, type ViewMode } from "@/lib/catalog/filters";
import { GridIcon, LargeIcon, ListIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { useCatalog } from "./CatalogProvider";
import { Listbox } from "./Listbox";

const SORT_LABEL: Record<SortKey, string> = {
  new: "sortNew",
  "price-asc": "sortPriceAsc",
  "price-desc": "sortPriceDesc",
  "area-desc": "sortArea",
};

/**
 * One row above the feed: the count on the left; sort and view on the right.
 * Phones switch between large cards and two columns of small ones (as on
 * Domlivo); tablets and desktops between cards and wide rows.
 */
export function Toolbar({ total }: { total: number }) {
  const t = useTranslations("filters");
  const { filters, apply } = useCatalog();
  const setView = (v: ViewMode) => apply({ ...filters, view: v }, { keepPage: true });
  // "small" only exists on phones and "list" only from 768 px: each falls back to the cards
  const phoneView = filters.view === "small" ? "small" : "grid";
  const wideView = filters.view === "list" ? "list" : "grid";

  const toggle = (views: { v: ViewMode; icon: React.ReactNode; label: string }[], current: ViewMode, cls: string) => (
    <div className={cn("shrink-0 rounded-full bg-black/[0.05] p-1 dark:bg-[#1b1f21]", cls)} role="group" aria-label={t("view")}>
      {views.map(({ v, icon, label }) => (
        <button
          key={v}
          type="button"
          aria-pressed={current === v}
          aria-label={label}
          title={label}
          onClick={() => setView(v)}
          className={cn("grid size-8 place-items-center rounded-full transition-colors", current === v ? "bg-[#11693d] text-white" : "hover:text-[#22c55e]")}
          data-view={v}
        >
          {icon}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex items-center justify-between gap-2" data-toolbar>
      <p className="min-w-0 truncate text-[13px] font-semibold whitespace-nowrap sm:text-[15px]" aria-live="polite" data-results-count>
        <span className="sm:hidden">{t("count", { count: total })}</span>
        <span className="max-sm:hidden">{t("found", { count: total })}</span>
      </p>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <Listbox
          inlineLabel
          bare
          align="right"
          label={t("sort")}
          value={filters.sort}
          options={SORT_KEYS.map((k) => ({ value: k, label: t(SORT_LABEL[k]) }))}
          onChange={(v) => apply({ ...filters, sort: v as SortKey })}
          buttonClassName="min-h-9 gap-1 rounded-full px-3 text-[13px] sm:min-h-10 sm:gap-1.5 sm:px-4 sm:text-[15px]"
          className="w-auto"
        />
        {toggle(
          [
            { v: "grid", icon: <LargeIcon size={17} />, label: t("large") },
            { v: "small", icon: <GridIcon size={17} />, label: t("small") },
          ],
          phoneView,
          "flex sm:hidden",
        )}
        {toggle(
          [
            { v: "grid", icon: <GridIcon size={17} />, label: t("grid") },
            { v: "list", icon: <ListIcon size={17} />, label: t("list") },
          ],
          wideView,
          "hidden md:flex",
        )}
      </div>
    </div>
  );
}
