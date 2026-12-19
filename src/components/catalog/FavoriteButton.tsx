"use client";

import { useTranslations } from "next-intl";
import { toggleFavorite, useFavorites } from "@/lib/favorites";
import { Heart } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/** Heart on a card photo or on the listing page: saves the listing in this browser. */
export function FavoriteButton({ id, className, size = 17 }: { id: string; className?: string; size?: number }) {
  const t = useTranslations("favorites");
  const on = useFavorites().includes(id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(id);
      }}
      aria-pressed={on}
      aria-label={on ? t("remove") : t("add")}
      title={on ? t("remove") : t("add")}
      className={cn("grid place-items-center rounded-full transition-colors", className)}
      data-favorite={id}
    >
      <Heart size={size} className={cn("transition-transform active:scale-90", on && "fill-[#ef4444] text-[#ef4444]")} />
    </button>
  );
}
