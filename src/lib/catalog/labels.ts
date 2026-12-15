import "server-only";
import { getTranslations } from "next-intl/server";

/** City / type names in the page language; unknown values (new ones added in the admin) show as typed. */
export async function getLabels(locale: string) {
  const tc = await getTranslations({ locale, namespace: "cities" });
  const tt = await getTranslations({ locale, namespace: "types" });
  return {
    city: (c: string) => (tc.has(c) ? tc(c) : c),
    type: (t: string) => (tt.has(t) ? tt(t) : t),
  };
}
