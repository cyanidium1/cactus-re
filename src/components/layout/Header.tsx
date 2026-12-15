import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/ui/Logo";
import { Socials } from "./Socials";
import { MenuDrawer } from "./MenuDrawer";
import { LanguageSwitch } from "./LanguageSwitch";

export async function Header() {
  const t = await getTranslations("meta");
  return (
    <header
      className="sticky top-0 z-50 border-b border-black/5 bg-white dark:border-white/10 dark:bg-black"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="container-x grid h-16 grid-cols-[1fr_auto] items-center gap-3 lg:grid-cols-[1fr_auto_1fr]">
        <Socials className="hidden lg:flex" />
        <Link href="/" aria-label={t("siteName")} className="justify-self-start text-[#11693d] lg:justify-self-center dark:text-white">
          <Logo className="h-7 w-auto sm:h-8" />
        </Link>
        <div className="flex items-center justify-end gap-2">
          <LanguageSwitch className="hidden sm:inline-flex" />
          <MenuDrawer />
        </div>
      </div>
    </header>
  );
}
