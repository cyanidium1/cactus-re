"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useFavorites } from "@/lib/favorites";
import type { CardData } from "@/lib/catalog/view";
import { PropertyCard } from "./PropertyCard";
import { Heart } from "@/components/ui/icons";

/** The listings saved with the heart, newest first; a removed heart takes its card off at once. */
export function FavoritesList() {
  const t = useTranslations("favorites");
  const locale = useLocale();
  const ids = useFavorites();
  const [cards, setCards] = useState<CardData[] | null>(null);
  const key = ids.join(",");

  useEffect(() => {
    if (!key) return void setCards([]);
    let live = true;
    // only fetch ids we do not have yet; a removed heart just filters the list
    setCards((have) => {
      const known = new Set((have ?? []).map((c) => c.id));
      const missing = key.split(",").filter((id) => !known.has(id));
      if (missing.length || !have)
        fetch(`/api/cards?locale=${locale}&ids=${encodeURIComponent(key)}`)
          .then((r) => r.json())
          .then((d: { cards: CardData[] }) => live && setCards(d.cards))
          .catch(() => live && setCards(have ?? []));
      return have;
    });
    return () => {
      live = false;
    };
  }, [key, locale]);

  const shown = (cards ?? []).filter((c) => ids.includes(c.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

  if (cards === null && ids.length)
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        {ids.slice(0, 3).map((id) => (
          <div key={id} className="tile aspect-[4/5] animate-pulse" />
        ))}
      </div>
    );

  if (!shown.length)
    return (
      <div className="tile flex flex-col items-center gap-4 px-6 py-14 text-center" data-favorites-empty>
        <Heart size={36} className="text-[#16a34a]" />
        <p className="max-w-sm text-[#5b6b68] dark:text-[#93a3a0]">{t("empty")}</p>
        <Link href="/" className="btn btn-primary">
          {t("toCatalog")}
        </Link>
      </div>
    );

  return (
    <>
      <p className="mb-4 text-[15px] font-semibold" data-favorites-count>
        {t("count", { count: shown.length })}
      </p>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {shown.map((c) => (
          <PropertyCard key={c.id} card={c} />
        ))}
      </div>
    </>
  );
}
