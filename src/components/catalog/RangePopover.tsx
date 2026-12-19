"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Range } from "@/lib/catalog/filters";
import { ChevronDown } from "@/components/ui/icons";
import { RangeField } from "./RangeField";
import { rangeLabel } from "./labels";
import { cn } from "@/lib/cn";

type Props = {
  kind: "price" | "area";
  label: string;
  value: Range;
  presets: Range[];
  onApply: (r: Range) => void;
  align?: "left" | "right";
};

/** Desktop: a field-looking button that opens presets + inputs; applies on Apply/Enter/preset. */
export function RangePopover({ kind, label, value, presets, onApply, align = "left" }: Props) {
  const t = useTranslations("filters");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Range>(value);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => setDraft(value), [value]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const has = Boolean(value.min || value.max);

  return (
    <div ref={root} className="relative min-w-0">
      <span className="label">{label}</span>
      <button type="button" className="field w-full justify-between gap-2" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>
        <span className={cn("truncate font-medium", !has && "text-[#5b6b68] dark:text-[#93a3a0]")}>{rangeLabel(value, locale, t, kind)}</span>
        <ChevronDown size={18} className={cn("shrink-0 opacity-60 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={label}
          className={cn(
            "absolute top-full z-40 mt-2 w-[22rem] animate-fade-in rounded-2xl border border-black/10 bg-white p-4 shadow-2xl dark:border-white/10 dark:bg-[#1b1f21]",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          <RangeField
            kind={kind}
            idPrefix={`pop-${kind}`}
            value={draft}
            presets={presets}
            onChange={(r) => {
              setDraft(r);
              // A preset tap is a complete choice: apply it at once.
              const isPreset = presets.some((p) => (p.min ?? 0) === (r.min ?? 0) && (p.max ?? 0) === (r.max ?? 0)) || (!r.min && !r.max);
              if (isPreset) {
                onApply(r);
                setOpen(false);
              }
            }}
            onSubmit={(r) => {
              onApply(r);
              setOpen(false);
            }}
          />
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setDraft({});
                onApply({});
                setOpen(false);
              }}
            >
              {t("resetShort")}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onApply(draft);
                setOpen(false);
              }}
            >
              {t("apply")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
