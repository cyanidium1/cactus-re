import type { Metadata } from "next";
import { social, localePath } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCatalogIndex, getCardsByIds } from "@/lib/sanity/queries";
import { parseFilters, runCatalog, toCompact } from "@/lib/catalog/filters";
import { toCard, type Locale } from "@/lib/catalog/view";
import { getLabels } from "@/lib/catalog/labels";
import { Hero } from "@/components/catalog/Hero";
import { CatalogProvider } from "@/components/catalog/CatalogProvider";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { Toolbar } from "@/components/catalog/Toolbar";
import { Results } from "@/components/catalog/Results";
import { Pagination } from "@/components/catalog/Pagination";
import { resolveLocale } from "@/i18n/locale";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const TYPE_ORDER = ["Apartment", "Villa", "House", "Land", "Hotel", "Office", "Commercial property"];

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "meta" });
  const filtered = Object.keys(sp).length > 0;
  return {
    title: { absolute: t("homeTitle") },
    description: t("homeDescription"),
    alternates: {
      canonical: locale === "ru" ? "/" : "/en",
      languages: { ru: "/", en: "/en", "x-default": "/" },
    },
    ...social(locale, { title: t("homeTitle"), description: t("homeDescription"), path: localePath(locale, "/") }),
    // Filter combinations are endless: only the clean catalog is indexed.
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function HomePage({ params, searchParams }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);
  const filters = parseFilters(await searchParams);
  const [index, labels] = await Promise.all([getCatalogIndex(), getLabels(locale)]);
  const { total, totalPages, page, pageIds } = runCatalog(index, filters);
  const cards = (await getCardsByIds(pageIds)).map((p) => toCard(p, locale as Locale, labels));

  const cityValues = [...new Set(index.map((i) => i.city).filter((c): c is string => Boolean(c)))];
  const cities = cityValues.map((c) => ({ value: c, label: labels.city(c) })).sort((a, b) => a.label.localeCompare(b.label, locale === "en" ? "en" : "ru"));
  const typeValues = [...new Set(index.map((i) => i.type).filter((c): c is string => Boolean(c)))];
  const types = typeValues
    .sort((a, b) => (TYPE_ORDER.indexOf(a) + 1 || 99) - (TYPE_ORDER.indexOf(b) + 1 || 99))
    .map((v) => ({ value: v, label: labels.type(v) }));

  return (
    <CatalogProvider filters={{ ...filters, page }}>
      <Hero />
      <div className="container-x relative z-10 -mt-12 lg:-mt-16">
        <CatalogFilters index={toCompact(index)} cities={cities} types={types} />
      </div>
      <section id="results" className="container-x mt-7 scroll-mt-24 lg:mt-8" aria-labelledby="results-title">
        <h2 id="results-title" className="sr-only">
          {(await getTranslations({ locale, namespace: "nav" }))("catalogue")}
        </h2>
        <Toolbar total={total} />
        <Results cards={cards} />
        <Pagination page={page} totalPages={totalPages} />
      </section>
    </CatalogProvider>
  );
}
