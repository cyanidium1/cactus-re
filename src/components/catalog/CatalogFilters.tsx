"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import {
  AREA_PRESETS,
  EMPTY_FILTERS,
  PRICE_PRESETS,
  ROOM_KEYS,
  activeFilterCount,
  facetCounts,
  fromCompact,
  matches,
  type CompactItem,
  type Deal,
  type Filters,
  type Range,
  type RoomKey,
} from "@/lib/catalog/filters";
import { Sliders, XIcon, ArrowRight } from "@/components/ui/icons";
import { useBodyLock } from "@/components/ui/useBodyLock";
import { cn } from "@/lib/cn";
import { scrollToResults, useCatalog } from "./CatalogProvider";
import { Listbox } from "./Listbox";
import { RangeField } from "./RangeField";
import { RangePopover } from "./RangePopover";
import { rangeLabel, roomLabel } from "./labels";

type Opt = { value: string; label: string };

type Props = {
  index: CompactItem[];
  cities: Opt[];
  types: Opt[];
};

const DEALS: ("" | Deal)[] = ["", "Sell", "Rent"];

function withDeal(f: Filters, deal: Deal | undefined): Filters {
  // Sale and rent prices live on different scales: drop the price range when the deal flips.
  const flips = (f.deal ?? "") !== (deal ?? "") && Boolean(f.deal) && Boolean(deal);
  return { ...f, deal, ...(flips ? { minPrice: undefined, maxPrice: undefined } : {}) };
}

function toggleRoom(f: Filters, k: RoomKey): Filters {
  const rooms = f.rooms.includes(k) ? f.rooms.filter((r) => r !== k) : [...f.rooms, k];
  return { ...f, rooms: ROOM_KEYS.filter((r) => rooms.includes(r)) };
}

function reset(f: Filters): Filters {
  return { ...EMPTY_FILTERS, sort: f.sort, perPage: f.perPage, view: f.view };
}

export function CatalogFilters({ index, cities, types }: Props) {
  const t = useTranslations("filters");
  const { filters, apply } = useCatalog();
  const items = useMemo(() => fromCompact(index), [index]);
  const [sheet, setSheet] = useState(false);
  const counts = useMemo(() => facetCounts(items, filters), [items, filters]);
  const active = activeFilterCount(filters);

  const dealLabel = (d: "" | Deal) => (d === "Sell" ? t("buy") : d === "Rent" ? t("rent") : t("all"));
  // only cities that have listings for the other chosen filters (the chosen city always stays)
  const cityOptions = [
    { value: "", label: t("all") },
    ...cities.map((c) => ({ ...c, count: counts.city[c.value] ?? 0 })).filter((c) => c.count > 0 || c.value === filters.city),
  ];
  const locale = useLocale();
  const pricePresets = PRICE_PRESETS[filters.deal ?? "any"];
  const priceOn = (r: { min?: number; max?: number }) => (r.min ?? 0) === (filters.minPrice ?? 0) && (r.max ?? 0) === (filters.maxPrice ?? 0);
  const typeOptions = [{ value: "", label: t("all") }, ...types.map((c) => ({ ...c, count: counts.type[c.value] ?? 0 }))];

  return (
    <>
      {/* Desktop and tablets (768 px up): everything visible, applies at once */}
      <div className="tile hidden p-5 md:block lg:p-6" data-catalog-filters>
        <div className="grid grid-cols-2 items-end gap-4 lg:grid-cols-[auto_repeat(4,minmax(0,1fr))]">
          <div className="col-span-2 lg:col-span-1">
            <span className="label">{t("property")}</span>
            <div className="flex rounded-full bg-black/[0.05] p-1 *:flex-1 lg:*:flex-none dark:bg-[#1b1f21]" role="radiogroup" aria-label={t("property")}>
              {DEALS.map((d) => (
                <button
                  key={d || "all"}
                  type="button"
                  role="radio"
                  aria-checked={(filters.deal ?? "") === d}
                  onClick={() => apply(withDeal(filters, d || undefined))}
                  className={cn(
                    "h-9 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                    (filters.deal ?? "") === d ? "bg-[#11693d] text-white" : "hover:text-[#22c55e]",
                  )}
                >
                  {dealLabel(d)}
                  {d && <span className="ml-1.5 text-xs opacity-70 tabular-nums">{counts.deal[d] ?? 0}</span>}
                </button>
              ))}
            </div>
          </div>
          <Listbox label={t("city")} value={filters.city ?? ""} options={cityOptions} onChange={(v) => apply({ ...filters, city: v || undefined })} />
          <Listbox label={t("type")} value={filters.type ?? ""} options={typeOptions} onChange={(v) => apply({ ...filters, type: v || undefined })} />
          <RangePopover
            kind="price"
            label={t("price")}
            value={{ min: filters.minPrice, max: filters.maxPrice }}
            presets={PRICE_PRESETS[filters.deal ?? "any"]}
            onApply={(r) => apply({ ...filters, minPrice: r.min, maxPrice: r.max })}
          />
          <RangePopover
            kind="area"
            label={t("area")}
            align="right"
            value={{ min: filters.minArea, max: filters.maxArea }}
            presets={AREA_PRESETS}
            onApply={(r) => apply({ ...filters, minArea: r.min, maxArea: r.max })}
          />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("rooms")}>
            <span className="mr-1 text-sm font-semibold text-[#5b6b68] dark:text-[#93a3a0]">{t("rooms")}:</span>
            {ROOM_KEYS.map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={filters.rooms.includes(k)} onClick={() => apply(toggleRoom(filters, k))}>
                {roomLabel(k, t)}
                <span className="text-xs opacity-60 tabular-nums">{counts.rooms[k] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-3">
            <button type="button" className="btn btn-outline" onClick={() => apply(reset(filters))} disabled={!active}>
              {t("reset")}
            </button>
            {/* Domlivo button: the pill and its round arrow are one control */}
            <button type="button" className="group/go inline-flex items-center gap-1" onClick={() => scrollToResults()}>
              <span className="btn btn-primary min-w-40 group-hover/go:bg-[#15803d]">{t("search")}</span>
              <span className="grid size-11 place-items-center rounded-full bg-[#11693d] text-white transition-transform group-hover/go:translate-x-0.5 group-hover/go:bg-[#15803d]" aria-hidden="true">
                <ArrowRight size={18} />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Phones: deal tabs + one Filters button that opens a sheet */}
      <div className="tile p-3 md:hidden" data-catalog-filters>
        <div className="grid grid-cols-3 gap-1 rounded-full bg-black/[0.05] p-1 dark:bg-[#1b1f21]" role="radiogroup" aria-label={t("property")}>
          {DEALS.map((d) => (
            <button
              key={d || "all"}
              type="button"
              role="radio"
              aria-checked={(filters.deal ?? "") === d}
              onClick={() => apply(withDeal(filters, d || undefined))}
              className={cn(
                "h-10 rounded-full text-[15px] font-semibold transition-colors",
                (filters.deal ?? "") === d ? "bg-[#11693d] text-white shadow" : "text-[#33413e] dark:text-[#cfd8d5]",
              )}
            >
              {dealLabel(d)}
            </button>
          ))}
        </div>
        {/* Price right on the screen: one tap applies a range, a second tap clears it */}
        <div className="no-scrollbar -mx-3 mt-3 flex gap-2 overflow-x-auto px-3" role="group" aria-label={t("price")} data-price-chips>
          {pricePresets.map((r) => {
            const on = priceOn(r);
            return (
              <button
                key={`${r.min ?? 0}-${r.max ?? 0}`}
                type="button"
                className="chip shrink-0 whitespace-nowrap"
                aria-pressed={on}
                onClick={() => apply({ ...filters, minPrice: on ? undefined : r.min, maxPrice: on ? undefined : r.max })}
              >
                {rangeLabel(r, locale, t, "price")}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn btn-primary flex-1" onClick={() => setSheet(true)} data-open-filters>
            <Sliders size={18} />
            {t("filters")}
            {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-white text-xs text-[#11693d] tabular-nums">{active}</span>}
          </button>
          {active > 0 && (
            <button type="button" className="btn btn-outline px-4" onClick={() => apply(reset(filters))}>
              {t("resetShort")}
            </button>
          )}
        </div>
      </div>

      {sheet && <FilterSheet items={items} cities={cities} types={types} onClose={() => setSheet(false)} />}
    </>
  );
}

function FilterSheet({ items, cities, types, onClose }: { items: ReturnType<typeof fromCompact>; cities: Opt[]; types: Opt[]; onClose: () => void }) {
  const t = useTranslations("filters");
  const tn = useTranslations("nav");
  const { filters, apply } = useCatalog();
  const [draft, setDraft] = useState<Filters>(filters);
  const [mounted, setMounted] = useState(false);
  useBodyLock(true);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const counts = useMemo(() => facetCounts(items, draft), [items, draft]);
  const total = useMemo(() => items.filter((i) => matches(i, draft)).length, [items, draft]);
  const dealLabel = (d: "" | Deal) => (d === "Sell" ? t("buy") : d === "Rent" ? t("rent") : t("all"));

  if (!mounted) return null;

  const section = "border-b border-black/5 py-5 dark:border-white/10";
  const title = "mb-3 font-display text-[15px] font-semibold";

  return createPortal(
    <div className="fixed inset-0 z-[120] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={t("filters")}>
      <div className="absolute inset-0 animate-fade-in bg-black/60" onClick={onClose} aria-hidden="true" />
      <div className="relative flex max-h-[92dvh] animate-sheet-up flex-col rounded-t-2xl bg-white text-[#0b1215] dark:bg-[#111415] dark:text-[#e6ecea]">
        <div className="flex items-center justify-between border-b border-black/5 px-5 py-3 dark:border-white/10">
          <h2 className="font-display text-lg font-semibold">{t("filters")}</h2>
          <button type="button" onClick={onClose} aria-label={tn("close")} className="grid size-10 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10">
            <XIcon size={22} />
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain px-5">
          <section className={section}>
            <h3 className={title}>{t("property")}</h3>
            <div className="flex flex-wrap gap-2">
              {DEALS.map((d) => (
                <button key={d || "all"} type="button" className="chip" aria-pressed={(draft.deal ?? "") === d} onClick={() => setDraft(withDeal(draft, d || undefined))}>
                  {dealLabel(d)}
                  {d && <span className="text-xs opacity-60 tabular-nums">{counts.deal[d] ?? 0}</span>}
                </button>
              ))}
            </div>
          </section>

          <section className={section}>
            <h3 className={title}>{t("city")}</h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="chip" aria-pressed={!draft.city} onClick={() => setDraft({ ...draft, city: undefined })}>
                {t("all")}
              </button>
              {cities.map((c) => {
                const n = counts.city[c.value] ?? 0;
                const on = draft.city === c.value;
                if (!n && !on) return null; // no listings there for these filters
                return (
                  <button key={c.value} type="button" className="chip" aria-pressed={on} disabled={!n && !on} onClick={() => setDraft({ ...draft, city: on ? undefined : c.value })}>
                    {c.label}
                    <span className="text-xs opacity-60 tabular-nums">{n}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={section}>
            <h3 className={title}>{t("type")}</h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="chip" aria-pressed={!draft.type} onClick={() => setDraft({ ...draft, type: undefined })}>
                {t("all")}
              </button>
              {types.map((c) => {
                const n = counts.type[c.value] ?? 0;
                const on = draft.type === c.value;
                return (
                  <button key={c.value} type="button" className="chip" aria-pressed={on} disabled={!n && !on} onClick={() => setDraft({ ...draft, type: on ? undefined : c.value })}>
                    {c.label}
                    <span className="text-xs opacity-60 tabular-nums">{n}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={section}>
            <h3 className={title}>{t("price")}</h3>
            <RangeField
              kind="price"
              idPrefix="sheet-price"
              value={{ min: draft.minPrice, max: draft.maxPrice }}
              presets={PRICE_PRESETS[draft.deal ?? "any"]}
              onChange={(r: Range) => setDraft((d) => ({ ...d, minPrice: r.min, maxPrice: r.max }))}
            />
          </section>

          <section className={section}>
            <h3 className={title}>{t("area")}</h3>
            <RangeField
              kind="area"
              idPrefix="sheet-area"
              value={{ min: draft.minArea, max: draft.maxArea }}
              presets={AREA_PRESETS}
              onChange={(r: Range) => setDraft((d) => ({ ...d, minArea: r.min, maxArea: r.max }))}
            />
          </section>

          <section className="py-5">
            <h3 className={title}>{t("rooms")}</h3>
            <div className="flex flex-wrap gap-2">
              {ROOM_KEYS.map((k) => (
                <button key={k} type="button" className="chip" aria-pressed={draft.rooms.includes(k)} onClick={() => setDraft(toggleRoom(draft, k))}>
                  {roomLabel(k, t)}
                  <span className="text-xs opacity-60 tabular-nums">{counts.rooms[k] ?? 0}</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="flex gap-3 border-t border-black/5 px-5 pt-3 dark:border-white/10" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          <button type="button" className="btn btn-outline shrink-0 px-4" onClick={() => setDraft(reset(draft))}>
            {t("resetShort")}
          </button>
          <button
            type="button"
            className="btn btn-primary min-w-0 flex-1"
            disabled={total === 0}
            data-apply-filters
            onClick={() => {
              onClose();
              apply(draft, { scrollToResults: true });
            }}
          >
            {total ? t("show", { count: total }) : t("showNone")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
