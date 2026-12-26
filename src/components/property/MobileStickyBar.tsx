"use client";

import { useEffect } from "react";
import { RequestButton } from "@/components/layout/ActionButtons";
import { Messengers } from "@/components/layout/Messengers";

/**
 * Phone-only bottom bar on a listing (Domlivo layout): price and deal on the left, WhatsApp and
 * Telegram one tap away, "Связаться" opens the request form (the lead carries the page URL).
 */
export function MobileStickyBar({
  price,
  suffix,
  deal,
  label,
  about,
  chatText,
}: {
  price: string;
  suffix?: string;
  deal?: string;
  label: string;
  /** listing title, for the chat links inside the request form */
  about: string;
  chatText: string;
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

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white lg:hidden dark:border-white/10 dark:bg-[#000000]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      data-sticky-bar
      data-place="listing_bar"
    >
      <div className="container-x flex h-[4.5rem] items-center gap-2">
        <div className="mr-auto min-w-0">
          <p className="text-[15px] leading-tight font-bold whitespace-nowrap tabular-nums min-[400px]:text-[17px]">
            {price}
            {suffix && <span className="ml-1 text-xs font-medium text-[#5b6b68] dark:text-[#93a3a0]">{suffix}</span>}
          </p>
          {deal && <p className="mt-0.5 truncate text-xs text-[#5b6b68] dark:text-[#93a3a0]">{deal}</p>}
        </div>
        <Messengers text={chatText} variant="icons" iconClassName="size-11 rounded-xl" />
        <RequestButton context="property" about={about} className="btn btn-primary shrink-0 px-4 text-[15px]" label={label} />
      </div>
    </div>
  );
}
