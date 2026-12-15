import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("meta");
  return (
    <div className="container-x flex flex-col items-center gap-6 py-24 text-center">
      <p className="font-display text-6xl font-semibold text-[#11693d] dark:text-[#4ade80]">404</p>
      <h1 className="font-display text-h2 font-semibold">{t("notFound")}</h1>
      <Link href="/" className="btn btn-primary">
        {t("toHome")}
      </Link>
    </div>
  );
}
