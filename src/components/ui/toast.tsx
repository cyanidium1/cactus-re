"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

type Toast = { id: number; kind: "success" | "error"; text: string };
let listeners: ((t: Toast[]) => void)[] = [];
let toasts: Toast[] = [];
let seq = 0;

function emit() {
  for (const l of listeners) l(toasts);
}

export function showToast(kind: Toast["kind"], text: string) {
  const id = ++seq;
  toasts = [...toasts, { id, kind, text }];
  emit();
  window.setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 5000);
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    listeners.push(setItems);
    return () => {
      listeners = listeners.filter((l) => l !== setItems);
    };
  }, []);
  if (!mounted) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[150] flex flex-col items-center gap-2 px-3 sm:items-end sm:pr-6" aria-live="polite">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            "pointer-events-auto w-full max-w-sm animate-fade-in rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl",
            t.kind === "success" ? "bg-[#11693d]" : "bg-red-600",
          )}
        >
          {t.text}
        </div>
      ))}
    </div>,
    document.body,
  );
}
