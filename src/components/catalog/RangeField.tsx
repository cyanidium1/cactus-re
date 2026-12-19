"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Range } from "@/lib/catalog/filters";
import { groupDigits, parseDigits, rangeLabel } from "./labels";

type Props = {
  kind: "price" | "area";
  value: Range;
  presets: Range[];
  onChange: (r: Range) => void;
  /** called on Enter in an input */
  onSubmit?: (r: Range) => void;
  idPrefix: string;
};

/**
 * Phone-friendly range: one-tap preset chips plus two numeric inputs (numeric keyboard),
 * instead of the old drag slider.
 */
export function RangeField({ kind, value, presets, onChange, onSubmit, idPrefix }: Props) {
  const t = useTranslations("filters");
  const locale = useLocale();
  const [min, setMin] = useState(groupDigits(value.min));
  const [max, setMax] = useState(groupDigits(value.max));

  useEffect(() => {
    setMin(groupDigits(value.min));
    setMax(groupDigits(value.max));
  }, [value.min, value.max]);

  const isActive = (p: Range) => (p.min ?? 0) === (value.min ?? 0) && (p.max ?? 0) === (value.max ?? 0);
  const unit = kind === "price" ? "€" : t("m2");

  function commit(nextMin: string, nextMax: string): Range {
    let a = parseDigits(nextMin);
    let b = parseDigits(nextMax);
    if (a && b && a > b) [a, b] = [b, a];
    const r = { min: a, max: b };
    onChange(r);
    return r;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        {presets.map((p) => (
          <button
            key={`${p.min ?? 0}-${p.max ?? 0}`}
            type="button"
            className="chip justify-center ring-1 ring-black/[0.06] ring-inset dark:bg-white/[0.06] dark:ring-white/[0.08]"
            aria-pressed={isActive(p)}
            onClick={() => onChange(isActive(p) ? {} : p)}
          >
            {rangeLabel(p, locale, t, kind)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="field gap-2 ring-1 ring-black/10 ring-inset focus-within:ring-[#16a34a] dark:ring-white/[0.12]" htmlFor={`${idPrefix}-min`}>
          <span className="shrink-0 text-sm text-[#5b6b68] dark:text-[#93a3a0]">{t("from")}</span>
          <input
            id={`${idPrefix}-min`}
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            placeholder="0"
            value={min}
            onChange={(e) => setMin(groupDigits(parseDigits(e.target.value)))}
            onBlur={() => commit(min, max)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onSubmit?.(commit(min, max));
              }
            }}
          />
          <span className="shrink-0 text-sm text-[#5b6b68] dark:text-[#93a3a0]">{unit}</span>
        </label>
        <label className="field gap-2 ring-1 ring-black/10 ring-inset focus-within:ring-[#16a34a] dark:ring-white/[0.12]" htmlFor={`${idPrefix}-max`}>
          <span className="shrink-0 text-sm text-[#5b6b68] dark:text-[#93a3a0]">{t("to")}</span>
          <input
            id={`${idPrefix}-max`}
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            placeholder="∞"
            value={max}
            onChange={(e) => setMax(groupDigits(parseDigits(e.target.value)))}
            onBlur={() => commit(min, max)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onSubmit?.(commit(min, max));
              }
            }}
          />
          <span className="shrink-0 text-sm text-[#5b6b68] dark:text-[#93a3a0]">{unit}</span>
        </label>
      </div>
    </div>
  );
}
