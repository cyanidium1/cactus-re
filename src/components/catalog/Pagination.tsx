"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { filtersToQuery } from "@/lib/catalog/filters";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { scrollToResults, useCatalog } from "./CatalogProvider";

function pages(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const from = Math.max(2, current - 1);
  const to = Math.min(total - 1, current + 1);
  if (from > 2) out.push("…");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < total - 1) out.push("…");
  out.push(total);
  return out;
}

/** Real links (?page=N): crawlable, open in a new tab, and Back returns to the same page. */
export function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  const t = useTranslations("pagination");
  const { filters, pending } = useCatalog();
  if (totalPages <= 1) return null;
  const href = (p: number) => `/${filtersToQuery({ ...filters, page: p })}`;
  const onNav = () => scrollToResults("instant" as ScrollBehavior);
  const cls = "grid h-11 min-w-11 place-items-center rounded-xl px-3 text-[15px] font-semibold tabular-nums transition-colors";

  return (
    <nav className={cn("mt-8 flex items-center justify-center gap-1.5", pending && "opacity-60")} aria-label={t("page", { page })}>
      {page > 1 ? (
        <Link href={href(page - 1)} scroll={false} onClick={onNav} className={cn(cls, "hover:bg-[#11693d]/10")} aria-label={t("prev")} rel="prev">
          <ChevronLeft size={20} />
        </Link>
      ) : (
        <span className={cn(cls, "opacity-30")} aria-hidden="true">
          <ChevronLeft size={20} />
        </span>
      )}
      {pages(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`gap${i}`} className="px-1 text-[#5b6b68]" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            scroll={false}
            onClick={onNav}
            aria-label={t("page", { page: p })}
            aria-current={p === page ? "page" : undefined}
            className={cn(cls, p === page ? "bg-[#11693d] text-white shadow-[var(--shadow-glow)]" : "hover:bg-[#11693d]/10", p !== page && Math.abs(p - page) > 1 && p !== 1 && p !== totalPages && "hidden sm:grid")}
          >
            {p}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={href(page + 1)} scroll={false} onClick={onNav} className={cn(cls, "hover:bg-[#11693d]/10")} aria-label={t("next")} rel="next">
          <ChevronRight size={20} />
        </Link>
      ) : (
        <span className={cn(cls, "opacity-30")} aria-hidden="true">
          <ChevronRight size={20} />
        </span>
      )}
    </nav>
  );
}
