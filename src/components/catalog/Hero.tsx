import { getTranslations } from "next-intl/server";

const DESKTOP = [1080, 1600, 2400];

/** Same three photos and title as before; light webp files, CSS-only crossfade. */
export async function Hero() {
  const t = await getTranslations("hero");
  return (
    <section className="relative isolate overflow-hidden bg-[#0b1215]">
      <div className="relative h-[min(72vw,26rem)] sm:h-[22rem] lg:h-[27rem]">
        {[1, 2, 3].map((n) => (
          <picture key={n} className="hero-slide" aria-hidden={n !== 1}>
            <source media="(max-width: 639px)" srcSet={`/images/hero/slider${n}-640.webp`} />
            <source media="(min-width: 640px)" srcSet={DESKTOP.map((w) => `/images/hero/slider${n}-${w}.webp ${w}w`).join(", ")} sizes="100vw" />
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
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/55" />
        <div className="container-x relative flex h-full flex-col items-center justify-center pb-14 text-center lg:pb-20">
          <h1 className="font-display text-[1.3rem] leading-[1.18] font-semibold sm:text-display text-white drop-shadow-[0_2px_16px_rgb(0_0_0/0.45)]">
            {t("line1")}
            <br />
            {t("line2")}
          </h1>
        </div>
      </div>
      {/* the old site's wave under the photo */}
      <svg
        aria-hidden="true"
        viewBox="0 0 2372 144"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-px left-1/2 h-[clamp(1.75rem,4vw,4.5rem)] w-[150%] -translate-x-1/2 fill-[#f6f8f7] dark:fill-[#05090b]"
      >
        <path d="M237 95.5V144h1897V63h-2.7c-1.6 0-10.2.7-19.3 1.5-22.2 1.9-89.7 7-126 9.5-492.4 33.3-1102.6 33.3-1595 0-50.9-3.5-137.5-10.1-149.2-11.5l-4.8-.6z" />
        <rect x="0" y="129" width="2372" height="15" />
      </svg>
    </section>
  );
}
