import type { Metadata } from "next";
import { social, localePath } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("privacyTitle"),
    ...social(locale, { title: `${t("privacyTitle")} — ${t("siteName")}`, description: t("homeDescription"), path: localePath(locale, "/privacy") }),
    alternates: { canonical: locale === "ru" ? "/privacy" : "/en/privacy", languages: { ru: "/privacy", en: "/en/privacy", "x-default": "/privacy" } },
  };
}

export default async function PrivacyPage({ params }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  const content = t.raw("content") as { title: string; text: string }[];
  return (
    <div className="container-x py-10 lg:py-14">
      <div className="lg:w-2/3">
        <h1 className="font-display text-h1 font-semibold">{t("title")}</h1>
        <div className="mt-8 flex flex-col gap-8">
          {content.map((s) => (
            <section key={s.title}>
              <h2 className="text-xl font-semibold">{s.title}</h2>
              <p className="mt-3 leading-relaxed text-[#33413e] dark:text-[#b8c4c1]">{s.text}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
