import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ru", "en"],
  defaultLocale: "ru",
  // Same URL shape as the old Pages Router i18n: Russian has no prefix, English lives under /en.
  localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];
