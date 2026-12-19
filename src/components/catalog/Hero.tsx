import { getTranslations } from "next-intl/server";

const DESKTOP = [1080, 1600, 2400];

/**
 * Same three photos and title as before, laid out as on Domlivo: a rounded
 * photo tile inside the page container, the title in capitals at the lower
 * left. Light webp files, CSS-only crossfade.
 */
export async function Hero() {
  const t = await getTranslations("hero");
  return (
    <section className="container-x">
      <div className="relative isolate h-[min(64vw,22rem)] overflow-hidden rounded-[1.75rem] bg-[#0b1215] sm:h-[22rem] lg:h-[26rem]">
        {[1, 2, 3].map((n) => (
          <picture key={n} className="hero-slide" aria-hidden={n !== 1}>
            <source media="(max-width: 639px)" srcSet={`/images/hero/slider${n}-640.webp`} />
            <source media="(min-width: 640px)" srcSet={DESKTOP.map((w) => `/images/hero/slider${n}-${w}.webp ${w}w`).join(", ")} sizes="(min-width: 1240px) 1200px, 100vw" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/images/hero/slider${n}-1600.webp`}
              alt=""
              className="h-full w-full object-cover"
              loading={n === 1 ? "eager" : "lazy"}
              fetchPriority={n === 1 ? "high" : "low"}
              decoding={n === 1 ? "sync" : "async"}
            />
          </picture>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
        <div className="relative flex h-full flex-col justify-end p-5 sm:p-8 lg:p-10">
          <h1 className="heading-caps max-w-[22ch] text-[1.25rem] text-white sm:text-[1.9rem] lg:text-[2.6rem]">
            {t("line1")} {t("line2")}
          </h1>
        </div>
      </div>
    </section>
  );
}
