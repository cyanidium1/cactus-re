import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { FavoritesList } from "@/components/catalog/FavoritesList";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "favorites" });
  const m = await getTranslations({ locale, namespace: "meta" });
  // a personal list kept in the browser: nothing for search engines
  return { title: `${t("title")} — ${m("siteName")}`, robots: { index: false, follow: true } };
}

export default async function FavoritesPage({ params }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);
  const t = await getTranslations("favorites");
  return (
    <div className="container-x py-8 lg:py-12">
      <h1 className="heading-caps text-[1.4rem] sm:text-[1.8rem]">{t("title")}</h1>
      <div className="mt-6">
        <FavoritesList />
      </div>
    </div>
  );
}
