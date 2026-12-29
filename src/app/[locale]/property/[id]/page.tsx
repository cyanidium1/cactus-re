import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCardsByIds, getCatalogIndex, getProperty } from "@/lib/sanity/queries";
import { FavoriteButton } from "@/components/catalog/FavoriteButton";
import { ShareButton } from "@/components/catalog/ShareButton";
import { pick, propertyPhotos, roomsLabel, toCard, type Locale } from "@/lib/catalog/view";
import { getLabels } from "@/lib/catalog/labels";
import { capitalize, clean, excerpt, formatArea, formatPrice, formatPricePerM2, tidyTitle } from "@/lib/format";
import { photoUrl } from "@/lib/images";
import { ogListing, social, localePath } from "@/lib/seo";
import { CONTACTS, SITE_URL } from "@/lib/contacts";
import { PropertyGallery } from "@/components/property/PropertyGallery";
import { YouTube } from "@/components/property/YouTube";
import { youtubeId } from "@/lib/youtube";
import { MobileStickyBar } from "@/components/property/MobileStickyBar";
import { Breadcrumbs } from "@/components/property/Breadcrumbs";
import { RequestButton, ContactButton } from "@/components/layout/ActionButtons";
import { Socials } from "@/components/layout/Socials";
import { Messengers } from "@/components/layout/Messengers";
import { PropertyCard } from "@/components/catalog/PropertyCard";
import { AreaIcon, BathIcon, BedIcon, MapPin } from "@/components/ui/icons";
import { resolveLocale } from "@/i18n/locale";

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const locale = await resolveLocale(params);
  const p = await getProperty(id);
  if (!p) return {};
  const title = tidyTitle(pick(locale as Locale, p.titleRussian, p.titleEnglish));
  const labels = await getLabels(locale);
  const tc = await getTranslations({ locale, namespace: "card" });
  const tf = await getTranslations({ locale, namespace: "filters" });
  // Preview line built from the listing itself: price, city, area, rooms, then the start of the description.
  const facts = [
    p.price != null ? formatPrice(p.price, locale as Locale) + (p.deal === "Rent" ? ` ${tc("perMonth")}` : "") : null,
    p.city ? labels.city(p.city) : null,
    formatArea(p.areaActual, locale as Locale) ? `${formatArea(p.areaActual, locale as Locale)} ${tf("m2")}` : null,
    roomsLabel(locale as Locale, clean(pick(locale as Locale, p.roomsRussian, p.roomsEnglish))),
  ].filter(Boolean).join(" · ");
  const text = excerpt(pick(locale as Locale, p.descriptionRussian, p.descriptionEnglish), 150);
  const description = [facts, text].filter(Boolean).join(". ");
  const photo = propertyPhotos(p)[0];
  return {
    title,
    description,
    alternates: {
      canonical: locale === "ru" ? `/property/${id}` : `/en/property/${id}`,
      languages: { ru: `/property/${id}`, en: `/en/property/${id}`, "x-default": `/property/${id}` },
    },
    ...social(locale, {
      title,
      description,
      path: localePath(locale, `/property/${id}`),
      image: { ...ogListing(locale, p._id, [p.type, p.city, p.deal, p.price, p.areaActual, p.roomsRussian, p.roomsEnglish, photo?.id]), alt: title },
    }),
  };
}

export default async function PropertyPage({ params }: Props) {
  const { id } = await params;
  const locale = await resolveLocale(params);
  setRequestLocale(locale);
  const p = await getProperty(id);
  if (!p) notFound();

  const loc = locale as Locale;
  const t = await getTranslations("property");
  const tc = await getTranslations("card");
  const labels = await getLabels(locale);
  const title = tidyTitle(pick(loc, p.titleRussian, p.titleEnglish));
  const description = pick(loc, p.descriptionRussian, p.descriptionEnglish);
  const photos = propertyPhotos(p);
  const isRent = p.deal === "Rent";
  const price = formatPrice(p.price, loc);
  const ppm = p.deal === "Sell" ? formatPricePerM2(p.price, p.areaActual, loc) : null;
  const rooms = capitalize(roomsLabel(loc, pick(loc, p.roomsRussian, p.roomsEnglish)) ?? "");
  const condition = pick(loc, p.stateRussian, p.stateEnglish);
  const area = formatArea(p.areaActual, loc);
  // the certificate area only when it says something the actual area does not
  const areaCert = p.areaCertificate != null && p.areaCertificate !== p.areaActual ? formatArea(p.areaCertificate, loc) : null;
  const video = youtubeId(p.youtubeLink);
  const mapLink = clean(p.locationGmapsLink).startsWith("http") ? clean(p.locationGmapsLink) : null;
  const homeHref = locale === "ru" ? "/" : "/en";

  // Similar: same deal and city first, closest in price.
  const index = await getCatalogIndex();
  const similarIds = index
    .filter((i) => i.id !== p._id && i.deal === p.deal && (i.city === p.city || i.type === p.type))
    .sort((a, b) => Number(b.city === p.city) - Number(a.city === p.city) || Math.abs((a.price ?? 0) - (p.price ?? 0)) - Math.abs((b.price ?? 0) - (p.price ?? 0)))
    .slice(0, 3)
    .map((i) => i.id);
  const similar = (await getCardsByIds(similarIds)).map((s) => toCard(s, loc, labels));

  const tfm = await getTranslations("filters");
  const facts: [string, string | null][] = [
    [t("city"), p.city ? labels.city(p.city) : null],
    [t("type"), p.type ? labels.type(p.type) : null],
    [t("roomsNumber"), rooms || null],
    [t("areaAct"), area ? `${area} ${tfm("m2")}` : null],
    [t("areaCertified"), areaCert ? `${areaCert} ${tfm("m2")}` : null],
    [t("bathrooms"), clean(p.bathroomNumber) || null],
    [t("condition"), condition || null],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Offer",
    name: title,
    url: `${SITE_URL}${locale === "ru" ? "" : "/en"}/property/${p._id}`,
    price: p.price ?? undefined,
    priceCurrency: "EUR",
    image: photos.slice(0, 4).map((ph) => photoUrl(ph, 1200)),
    itemOffered: {
      "@type": p.type === "House" || p.type === "Villa" ? "SingleFamilyResidence" : "Accommodation",
      name: title,
      floorSize: p.areaActual ? { "@type": "QuantitativeValue", value: p.areaActual, unitCode: "MTK" } : undefined,
      address: p.city ? { "@type": "PostalAddress", addressLocality: p.city, addressCountry: "AL" } : undefined,
    },
    seller: { "@type": "RealEstateAgent", name: "Cactus Real Estate", telephone: CONTACTS.phone, email: CONTACTS.email },
  };

  const tf = await getTranslations("filters");
  const pageUrl = `${SITE_URL}${locale === "ru" ? "" : "/en"}/property/${p._id}`;
  const catalogBase = locale === "ru" ? "/" : "/en";
  const crumbs = [
    ...(p.city ? [{ label: labels.city(p.city), href: `${catalogBase}?city=${encodeURIComponent(p.city)}` }] : []),
    ...(p.type ? [{ label: labels.type(p.type), href: `${catalogBase}?${p.city ? `city=${encodeURIComponent(p.city)}&` : ""}propertyType=${encodeURIComponent(p.type)}` }] : []),
  ];
  const keyFacts = [
    area ? { key: "area", Icon: AreaIcon, value: `${area} ${tf("m2")}`, caption: tf("area") } : null,
    rooms ? { key: "rooms", Icon: BedIcon, value: rooms, caption: tc("rooms") } : null,
    clean(p.bathroomNumber) ? { key: "baths", Icon: BathIcon, value: clean(p.bathroomNumber), caption: tc("bathrooms") } : null,
  ].filter((x): x is NonNullable<typeof x> => x !== null);
  const dealLabel = p.deal ? (isRent ? t("rent") : t("sell")) : undefined;
  // WhatsApp opens with the listing already in the message: its title and link, nothing else.
  const chatText = `${title}\n${pageUrl}`;
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("catalogue"), item: `${SITE_URL}${catalogBase === "/" ? "" : catalogBase}` },
      ...crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 2, name: c.label, item: `${SITE_URL}${c.href}` })),
      { "@type": "ListItem", position: crumbs.length + 2, name: title },
    ],
  };
  const sectionTitle = "text-lg font-semibold lg:text-xl";

  return (
    <>
      <article className="container-x pt-4 pb-6 lg:pt-6">
        <Breadcrumbs id={p._id} homeHref={homeHref} crumbs={crumbs} current={title} />

        {/* Title row (Domlivo): what and where on the left, how much and what to do on the right. */}
        <div className="mt-3 grid items-start gap-4 lg:mt-4 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-12">
            <div className="flex items-start justify-between gap-6">
              <h1 className="heading-caps min-w-0 text-[1.2rem] text-balance [overflow-wrap:anywhere] sm:text-[1.5rem] lg:text-[1.85rem]">{title}</h1>
              <div className="hidden shrink-0 lg:block" data-place="listing">
                <ShareButton id={p._id} title={title} url={pageUrl} withLabel className="btn btn-outline" />
              </div>
            </div>
            {p.city && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[15px] text-[#5b6b68] dark:text-[#93a3a0]">
                <MapPin size={16} className="shrink-0" /> {labels.city(p.city)}
                {mapLink && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a href={mapLink} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-[#16a34a] hover:underline dark:hover:text-[#4ade80]">
                      {t("mapShort")}
                    </a>
                  </>
                )}
              </p>
            )}
            {keyFacts.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-x-7 gap-y-3" data-key-facts>
                {keyFacts.map(({ key, Icon, value, caption }) => (
                  <li key={key} className="flex items-center gap-2.5">
                    <Icon size={22} className="shrink-0 text-[#16a34a]" />
                    <span className="leading-tight">
                      <span className="block font-semibold whitespace-nowrap">{value}</span>
                      <span className="block text-xs text-[#5b6b68] dark:text-[#93a3a0]">{caption}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="min-w-0 lg:hidden" data-price-box data-place="listing">
            <div className="flex items-center gap-2">
              <p className="text-[1.6rem] leading-none font-bold whitespace-nowrap tabular-nums lg:text-[2rem]">
                {price}
                {isRent && <span className="ml-1 text-base font-medium text-[#5b6b68] dark:text-[#93a3a0]">{tc("perMonth")}</span>}
              </p>
              <ShareButton id={p._id} title={title} url={pageUrl} size={20} className="ml-auto size-11 border border-black/10 hover:border-[#16a34a] dark:border-white/15" />
              <FavoriteButton id={p._id} size={20} className="size-11 border border-black/10 hover:border-[#ef4444]/50 dark:border-white/15" />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              {dealLabel && <span className="rounded-full bg-[#11693d]/12 px-2.5 py-0.5 text-sm font-semibold text-[#11693d] dark:bg-[#16a34a]/15 dark:text-[#4ade80]">{dealLabel}</span>}
              {ppm && <p className="text-sm text-[#5b6b68] tabular-nums dark:text-[#93a3a0]">{ppm}</p>}
            </div>
          </div>
        </div>

        <div className="mt-4 lg:mt-6">
          <PropertyGallery photos={photos} title={title} />
        </div>

        <div className="mt-6 grid items-start gap-6 lg:mt-8 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-8">
            <section className="tile p-5 lg:p-6">
              <h2 className={sectionTitle}>{t("propertyInfo")}</h2>
              <dl className="relative mt-3 grid gap-x-8 text-[15px] sm:grid-cols-2">
                {facts
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4 border-b border-black/5 py-2.5 last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0 dark:border-white/10">
                      <dt className="text-[#5b6b68] dark:text-[#93a3a0]">{k.replace(/:\s*$/, "")}</dt>
                      <dd className="text-right font-medium [overflow-wrap:anywhere] first-letter:uppercase">{v}</dd>
                    </div>
                  ))}
              </dl>
            </section>

            {description && (
              <section className="mt-7">
                <h2 className={sectionTitle}>{t("description")}</h2>
                <div className="mt-3 max-w-[68ch] text-base leading-relaxed whitespace-pre-line text-[#33413e] [overflow-wrap:anywhere] lg:text-[17px] dark:text-[#b8c4c1]">{description}</div>
              </section>
            )}

            {video && (
              <section className="mt-7">
                <h2 className={sectionTitle}>{t("video")}</h2>
                <div className="mt-3">
                  <YouTube id={video} title={title} label={t("playVideo")} />
                </div>
              </section>
            )}

            {mapLink && (
              <a href={mapLink} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-6">
                <MapPin size={18} /> {t("map")}
              </a>
            )}
          </div>

          <aside className="min-w-0 lg:sticky lg:top-24 lg:col-span-4">
            <div className="tile mb-4 hidden p-5 lg:block" data-aside-price data-place="listing">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-[1.85rem] leading-none font-bold whitespace-nowrap tabular-nums">
                  {price}
                  {isRent && <span className="ml-1 text-base font-medium text-[#5b6b68] dark:text-[#93a3a0]">{tc("perMonth")}</span>}
                </p>
                {dealLabel && <span className="rounded-full bg-[#11693d]/12 px-2.5 py-0.5 text-sm font-semibold text-[#11693d] dark:bg-[#16a34a]/15 dark:text-[#4ade80]">{dealLabel}</span>}
                <FavoriteButton id={p._id} size={20} className="ml-auto size-11 border border-black/10 hover:border-[#ef4444]/50 dark:border-white/15" />
              </div>
              {ppm && <p className="mt-2 text-sm text-[#5b6b68] tabular-nums dark:text-[#93a3a0]">{ppm}</p>}
              <div className="mt-5 grid gap-2">
                <RequestButton context="property" about={title} className="btn btn-primary w-full" label={t("btnSubmitReq")} />
                <ContactButton className="btn btn-outline w-full" text={chatText} />
              </div>
              <Messengers text={chatText} className="mt-2" />
            </div>
            <div className="tile p-5" data-place="agent">
              <p className="text-sm text-[#5b6b68] dark:text-[#93a3a0]">{t("realtor")}</p>
              <p className="mt-0.5 text-lg font-semibold">{t("realtorName")}</p>
              <a href={CONTACTS.phoneHref} className="mt-1 inline-block text-lg whitespace-nowrap tabular-nums hover:text-[#16a34a]">
                {CONTACTS.phone}
              </a>
              <Socials set="full" size="sm" className="mt-3 flex-wrap" />
            </div>
          </aside>
        </div>
      </article>

      {similar.length > 0 && (
        <section className="container-x mt-6 lg:mt-10" aria-labelledby="similar-title">
          <h2 id="similar-title" className={sectionTitle}>
            {t("similar")}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-6 lg:grid-cols-3">
            {similar.map((c) => (
              <PropertyCard key={c.id} card={c} view="small" />
            ))}
          </div>
        </section>
      )}

      <div className="h-14 lg:hidden" aria-hidden="true" />
      <MobileStickyBar
        price={price}
        suffix={isRent ? tc("perMonth") : undefined}
        deal={dealLabel}
        label={t("btnContactUS")}
        about={title}
        chatText={chatText}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
