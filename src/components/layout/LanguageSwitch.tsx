"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/cn";

/** RU | EN pills. Keeps the current page and its filters (query string). */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("nav");

  return (
    <div className={cn("inline-flex rounded-full border border-black/10 p-0.5 dark:border-white/15", className)} role="group" aria-label={t("language")}>
      {routing.locales.map((l) => (
        <Link
          key={l}
          href={pathname}
          locale={l}
          hrefLang={l}
          aria-current={l === locale ? "true" : undefined}
          onClick={(e) => {
            e.preventDefault();
            if (l === locale) return;
            router.replace(`${pathname}${window.location.search}`, { locale: l, scroll: false });
          }}
          className={cn(
            "grid h-8 min-w-10 place-items-center rounded-full px-2.5 text-xs font-bold tracking-wide uppercase transition-colors",
            l === locale ? "bg-[#11693d] text-white" : "text-[#5b6b68] hover:text-[#11693d] dark:text-[#93a3a0] dark:hover:text-white",
          )}
        >
          {l}
        </Link>
      ))}
    </div>
  );
}
