"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronRight } from "@/components/ui/icons";
import { readCatalogOrigin } from "@/components/catalog/origin";

type Crumb = { label: string; href: string };

/**
 * Каталог › Город › Тип › объект. "Каталог" steps back in history when the visitor came from the
 * catalog (same filters, page and scroll); city and type open the catalog filtered by them.
 * The current listing is hidden on phones: the H1 right below names it in full.
 */
export function Breadcrumbs({ id, homeHref, crumbs, current }: { id: string; homeHref: string; crumbs: Crumb[]; current: string }) {
  const t = useTranslations("property");
  const [origin, setOrigin] = useState<{ href: string; id: string } | null>(null);
  useEffect(() => setOrigin(readCatalogOrigin()), []);
  const back = origin?.href ?? homeHref;
  const link = "relative whitespace-nowrap transition-colors hover:text-[#16a34a] dark:hover:text-[#4ade80] after:absolute after:-inset-x-1 after:-inset-y-3 after:content-['']";
  const sep = <ChevronRight size={14} className="shrink-0 opacity-50" aria-hidden="true" />;

  return (
    <nav aria-label={t("breadcrumbs")} className="min-w-0 text-sm text-[#5b6b68] dark:text-[#93a3a0]">
      <ol className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
        <li className="flex items-center">
          <a
            href={back}
            onClick={(e) => {
              if (origin?.id === id && window.history.length > 1) {
                e.preventDefault();
                window.history.back();
              }
            }}
            className={link}
            data-back-to-catalog
          >
            {t("catalogue")}
          </a>
        </li>
        {crumbs.map((c) => (
          <li key={c.href} className="flex items-center gap-x-1.5">
            {sep}
            <a href={c.href} className={link}>
              {c.label}
            </a>
          </li>
        ))}
        <li className="flex min-w-0 flex-1 items-center gap-x-1.5 max-sm:hidden">
          {sep}
          <span className="min-w-0 truncate font-medium text-[#0b1215] dark:text-[#e6ecea]" aria-current="page" title={current}>
            {current}
          </span>
        </li>
      </ol>
    </nav>
  );
}
