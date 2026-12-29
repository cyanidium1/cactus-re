"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { Check, ShareIcon } from "@/components/ui/icons";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";

/**
 * Shares a listing: the phone's own share sheet on touch screens, elsewhere the link is copied
 * and a short note says so. The link's preview picture is drawn by /og/property.
 */
export function ShareButton({
  id,
  title,
  url,
  size = 18,
  withLabel = false,
  className,
}: {
  id: string;
  title: string;
  /** absolute address of the listing */
  url: string;
  size?: number;
  withLabel?: boolean;
  className?: string;
}) {
  const t = useTranslations("share");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function share(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    const place = e.currentTarget.closest<HTMLElement>("[data-place]")?.dataset.place ?? "page";
    const native = typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches;
    track("share_click", { place, listing: id, method: native ? "native" : "copy" });
    if (native) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        // closed by the visitor: nothing to do; anything else falls back to copying
        if ((err as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt(t("copy"), url);
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  }

  const Icon = copied ? Check : ShareIcon;
  return (
    <>
      <button
        type="button"
        onClick={share}
        aria-label={withLabel ? undefined : t("share")}
        title={withLabel ? undefined : t("share")}
        className={cn(withLabel ? "inline-flex items-center gap-2" : "grid shrink-0 place-items-center rounded-full transition-colors", className)}
        data-share={id}
      >
        <Icon size={size} />
        {withLabel && t("share")}
      </button>
      {copied &&
        createPortal(
          <div
            role="status"
            className="pointer-events-none fixed inset-x-0 z-[200] flex justify-center px-4"
            style={{ bottom: "calc(var(--sticky-bar, 0px) + env(safe-area-inset-bottom) + 1.25rem)" }}
            data-share-note
          >
            <span className="flex items-center gap-2 rounded-full bg-[#11693d] px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
              <Check size={16} /> {t("copied")}
            </span>
          </div>,
          document.body,
        )}
    </>
  );
}
