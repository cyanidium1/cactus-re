"use client";

import { useEffect } from "react";
import { RequestButton } from "@/components/layout/ActionButtons";
import { TelegramIcon, WhatsAppIcon } from "@/components/ui/icons";

/**
 * Phone-only bottom bar on a listing (Domlivo layout): price and deal on the left, WhatsApp and
 * Telegram one tap away, "Связаться" opens the request form (the lead carries the page URL).
 */
export function MobileStickyBar({
  price,
  suffix,
  deal,
  label,
  whatsappHref,
  telegramHref,
}: {
  price: string;
  suffix?: string;
  deal?: string;
  label: string;
  whatsappHref: string;
  telegramHref: string;
}) {
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const set = () => document.documentElement.style.setProperty("--sticky-bar", mq.matches ? "4.5rem" : "0px");
    set();
    mq.addEventListener("change", set);
    return () => {
      mq.removeEventListener("change", set);
      document.documentElement.style.removeProperty("--sticky-bar");
    };
  }, []);

  const icon =
    "grid size-11 shrink-0 place-items-center rounded-xl border border-black/10 text-[#11693d] transition-colors hover:border-[#16a34a] dark:border-white/15 dark:text-[#4ade80]";
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white lg:hidden dark:border-white/10 dark:bg-[#05090b]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      data-sticky-bar
    >
      <div className="container-x flex h-[4.5rem] items-center gap-2">
        <div className="mr-auto min-w-0">
          <p className="text-[15px] leading-tight font-bold whitespace-nowrap tabular-nums min-[400px]:text-[17px]">
            {price}
            {suffix && <span className="ml-1 text-xs font-medium text-[#5b6b68] dark:text-[#93a3a0]">{suffix}</span>}
          </p>
          {deal && <p className="mt-0.5 truncate text-xs text-[#5b6b68] dark:text-[#93a3a0]">{deal}</p>}
        </div>
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className={icon} data-sticky-whatsapp>
          <WhatsAppIcon size={20} />
        </a>
        <a href={telegramHref} target="_blank" rel="noopener noreferrer" aria-label="Telegram" className={icon} data-sticky-telegram>
          <TelegramIcon size={20} />
        </a>
        <RequestButton context="property" className="btn btn-primary shrink-0 px-4 text-[15px]" label={label} />
      </div>
    </div>
  );
}
