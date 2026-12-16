"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { filtersToQuery } from "@/lib/catalog/filters";
import { ChevronLeft } from "@/components/ui/icons";
import { scrollToResults, useCatalog } from "./CatalogProvider";

type Props = {
  /** The page the server rendered (`?page=`). */
  page: number;
  /** The last page on screen (the server page plus any appended). */
  last: number;
  totalPages: number;
  total: number;
  shown: number;
  loading: boolean;
  failed: boolean;
  onMore: () => void;
  /** Called when the control comes near the screen: fetch the next batch ahead. */
  onNear: () => void;
};

/**
 * "Show more", as on Domlivo: one control for people and for crawlers. The
 * next page is a real `<a href="?page=N">` in the server HTML, so a crawler
 * walks every page; a plain click is intercepted and appends the cards in
 * place. Every page of the catalog is also listed for crawlers and screen
 * readers (not drawn), so each listing is two clicks from the catalog.
 */
export function Pagination({ page, last, totalPages, total, shown, loading, failed, onMore, onNear }: Props) {
  const t = useTranslations("pagination");
  const { filters, pending } = useCatalog();
  const box = useRef<HTMLElement>(null);
  const href = (p: number) => `/${filtersToQuery({ ...filters, page: p })}`;

  useEffect(() => {
    const el = box.current;
    if (!el || last >= totalPages) return;
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && onNear(), { rootMargin: "1400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [last, totalPages, onNear]);

  if (totalPages <= 1) return null;
  const from = (page - 1) * filters.perPage + 1;
  const to = Math.min(from + shown - 1, total);

  return (
    <nav ref={box} className="mt-8 flex flex-col items-center gap-3" aria-label={t("nav")} data-feed-more>
      {last < totalPages && (
        <Link
          href={href(last + 1)}
          rel="next"
          scroll={false}
          prefetch={false}
          onClick={(e) => {
            // crawlers follow the href; a modified click still opens the page in a new tab
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            onMore();
          }}
          onPointerEnter={onNear}
          onFocus={onNear}
          aria-busy={loading || undefined}
          aria-disabled={pending || undefined}
          className="btn btn-primary min-w-60 px-8"
          data-show-more
        >
          {loading && (
            <svg className="size-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
          )}
          <span>{failed ? t("retry") : t("more")}</span>
        </Link>
      )}
      <p className="text-sm text-[#5b6b68] tabular-nums dark:text-[#93a3a0]" aria-live="polite" data-feed-shown>
        {t("shown", { from, to, total })}
      </p>
      {page > 1 && (
        <Link
          href={href(page - 1)}
          rel="prev"
          scroll={false}
          prefetch={false}
          onClick={() => scrollToResults("instant" as ScrollBehavior)}
          className="inline-flex items-center gap-1 text-sm text-[#5b6b68] underline-offset-4 hover:text-[#11693d] hover:underline dark:text-[#93a3a0]"
        >
          <ChevronLeft size={14} />
          {t("prev")}
        </Link>
      )}
      <ol className="sr-only">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
          <li key={p}>
            {p >= page && p <= last ? (
              <span aria-current={p === page ? "page" : undefined}>{t("page", { page: p })}</span>
            ) : (
              <Link href={href(p)} prefetch={false} scroll={false} onClick={() => scrollToResults("instant" as ScrollBehavior)}>
                {t("page", { page: p })}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
