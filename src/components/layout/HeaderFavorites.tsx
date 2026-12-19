"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useFavorites } from "@/lib/favorites";
import { Heart } from "@/components/ui/icons";

/** Heart in the header with the number of saved listings; leads to /favorites. */
export function HeaderFavorites() {
  const t = useTranslations("favorites");
  const n = useFavorites().length;
  return (
    <Link href="/favorites" aria-label={n ? `${t("title")}: ${n}` : t("title")} className="relative grid size-10 place-items-center rounded-full text-[#11693d] hover:bg-black/5 dark:text-[#4ade80] dark:hover:bg-white/10" data-header-favorites>
      <Heart size={19} className={n ? "fill-current" : undefined} />
      {n > 0 && (
        <span className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#ef4444] px-1 text-[11px] leading-none font-bold text-white tabular-nums">
          {n > 99 ? "99+" : n}
        </span>
      )}
    </Link>
  );
}
