"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export type Option = { value: string; label: string; count?: number; disabled?: boolean };

type Props = {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  className?: string;
  buttonClassName?: string;
  /** Show the label inside the button ("Сортировка: …") instead of above it */
  inlineLabel?: boolean;
  /** With inlineLabel: the label is only spoken (aria-label), the button shows the value alone */
  bare?: boolean;
  align?: "left" | "right";
};

/** The site's own dropdown (no native <select>): button + popover listbox, keyboard friendly. */
export function Listbox({ label, value, options, onChange, className, buttonClassName, inlineLabel, bare, align = "left" }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    const r = root.current?.getBoundingClientRect();
    setUp(Boolean(r && window.innerHeight - r.bottom < 300 && r.top > 300));
    const i = Math.max(0, options.findIndex((o) => o.value === value));
    setActive(i);
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest" }));
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, options, value]);

  function choose(o: Option) {
    if (o.disabled) return;
    setOpen(false);
    if (o.value !== value) onChange(o.value);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const dir = e.key === "ArrowDown" ? 1 : -1;
      let n = active;
      for (let k = 0; k < options.length; k++) {
        n = (n + dir + options.length) % options.length;
        if (!options[n].disabled) break;
      }
      setActive(n);
      list.current?.querySelector<HTMLElement>(`[data-i="${n}"]`)?.scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(options[active]);
    }
  }

  return (
    <div ref={root} className={cn("relative min-w-0", className)}>
      {!inlineLabel && (
        <span className="label" id={`${id}-l`}>
          {label}
        </span>
      )}
      <button
        type="button"
        className={cn("field w-full justify-between gap-2 text-left", buttonClassName)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={inlineLabel ? undefined : `${id}-l ${id}-b`}
        aria-label={inlineLabel ? `${label}: ${current?.label ?? ""}` : undefined}
        id={`${id}-b`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKeyDown}
      >
        <span className="min-w-0 truncate">
          {inlineLabel && !bare && <span className="text-[#5b6b68] dark:text-[#93a3a0]">{label}: </span>}
          <span className="font-medium">{current?.label}</span>
        </span>
        <ChevronDown size={18} className={cn("shrink-0 opacity-60 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul
          ref={list}
          role="listbox"
          aria-labelledby={inlineLabel ? `${id}-b` : `${id}-l`}
          aria-activedescendant={`${id}-o${active}`}
          tabIndex={-1}
          className={cn(
            "absolute z-40 max-h-72 min-w-full animate-fade-in overflow-y-auto overscroll-contain rounded-xl border border-black/10 bg-white p-1.5 shadow-2xl dark:border-white/10 dark:bg-[#1b1f21]",
            up ? "bottom-full mb-2" : "top-full mt-2",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-o${i}`}
              data-i={i}
              role="option"
              aria-selected={o.value === value}
              aria-disabled={o.disabled || undefined}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(o)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2.5 text-[15px] whitespace-nowrap",
                i === active && "bg-[#11693d]/10 dark:bg-white/10",
                o.value === value && "font-semibold text-[#11693d] dark:text-[#4ade80]",
                o.disabled && "cursor-default opacity-40",
              )}
            >
              <span className="flex items-center gap-2">
                <Check size={16} className={o.value === value ? "opacity-100" : "opacity-0"} />
                {o.label}
              </span>
              {o.count != null && <span className="text-sm text-[#5b6b68] tabular-nums dark:text-[#93a3a0]">{o.count}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
