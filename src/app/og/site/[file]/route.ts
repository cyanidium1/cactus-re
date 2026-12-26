import { getTranslations } from "next-intl/server";
import { renderCard } from "@/lib/og/card";

/** /og/site/ru.jpg, /og/site/en.jpg: the preview of every page that is not a listing. Drawn once, at build. */
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => [{ file: "ru.jpg" }, { file: "en.jpg" }];

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const locale = (await params).file === "en.jpg" ? "en" : "ru";
  const t = await getTranslations({ locale, namespace: "hero" });
  const jpg = await renderCard({ photo: null, title: `${t("line1")} ${t("line2")}`, cover: true });
  return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" } });
}
