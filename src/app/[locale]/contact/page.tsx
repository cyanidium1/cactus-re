import type { Metadata } from "next";
import { social, localePath } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RequestForm } from "@/components/forms/RequestForm";
import { Socials } from "@/components/layout/Socials";
import { Mail, MapPin, Phone } from "@/components/ui/icons";
import { CONTACTS } from "@/lib/contacts";
import { resolveLocale } from "@/i18n/locale";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("contactTitle"),
    ...social(locale, { title: `${t("contactTitle")} — ${t("siteName")}`, description: t("homeDescription"), path: localePath(locale, "/contact") }),
    alternates: { canonical: locale === "ru" ? "/contact" : "/en/contact", languages: { ru: "/contact", en: "/en/contact", "x-default": "/contact" } },
  };
}

export default async function ContactPage({ params }: Props) {
  const locale = await resolveLocale(params);
  setRequestLocale(locale);
  const t = await getTranslations("footer");
  const tm = await getTranslations("modal");
  const meta = await getTranslations("meta");
  const tp = await getTranslations("property");

  return (
    <div className="container-x py-10 lg:py-14">
      <h1 className="font-display text-h1 font-semibold">{meta("contactTitle")}</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="tile p-6 lg:col-span-5">
          <h2 className="text-lg font-semibold">{t("contactDetails")}</h2>
          <ul className="mt-5 flex flex-col gap-5">
            <li className="flex gap-3">
              <Phone size={20} className="mt-0.5 shrink-0 text-[#16a34a]" />
              <a href={CONTACTS.phoneHref} className="text-lg font-semibold whitespace-nowrap hover:text-[#16a34a]">
                {CONTACTS.phone}
              </a>
            </li>
            <li className="flex gap-3">
              <Mail size={20} className="mt-0.5 shrink-0 text-[#16a34a]" />
              <a href={`mailto:${CONTACTS.email}`} className="break-all hover:text-[#16a34a]">
                {CONTACTS.email}
              </a>
            </li>
            <li className="flex gap-3">
              <MapPin size={20} className="mt-0.5 shrink-0 text-[#16a34a]" />
              <div>
                <p>{t("address")}</p>
                <a href={CONTACTS.mapUrl} target="_blank" rel="noopener noreferrer" className="text-[#11693d] hover:underline dark:text-[#4ade80]">
                  {t("viewOnMap")}
                </a>
              </div>
            </li>
          </ul>
          <p className="mt-8 text-sm text-[#5b6b68] dark:text-[#93a3a0]">{tm("messengers")}</p>
          <Socials set="full" className="mt-3 flex-wrap" />
          <div className="mt-8 border-t border-black/5 pt-6 dark:border-white/10">
            <p className="text-sm text-[#5b6b68] dark:text-[#93a3a0]">{tp("realtor")}</p>
            <p className="mt-1 text-lg font-semibold">{tp("realtorName")}</p>
          </div>
        </div>
        <div className="tile p-6 lg:col-span-7">
          <h2 className="text-lg font-semibold">{tm("submitRequest")}</h2>
          <div className="mt-5">
            <RequestForm context="contact" />
          </div>
        </div>
      </div>
    </div>
  );
}
