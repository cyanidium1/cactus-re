import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/ui/Logo";
import { Socials } from "./Socials";
import { MenuDrawer } from "./MenuDrawer";
import { LanguageSwitch } from "./LanguageSwitch";
import { Phone } from "@/components/ui/icons";
import { CONTACTS } from "@/lib/contacts";

export async function Header() {
  const t = await getTranslations("meta");
  return (
    <header
      className="sticky top-0 z-50 bg-[#f3f5f4] pb-2 dark:bg-black"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 0.5rem)" }}
    >
      {/* Domlivo-style floating bar: a rounded panel on a solid strip of the page colour
          (solid, so nothing scrolls visibly under the iPhone address bar) */}
      <div className="container-x">
        <div className="grid h-14 grid-cols-[1fr_auto] items-center gap-3 rounded-full border border-black/[0.06] bg-white pr-2 pl-5 shadow-[0_8px_24px_-16px_rgb(15_23_42/0.35)] lg:grid-cols-[1fr_auto_1fr] lg:pl-3 dark:border-white/[0.08] dark:bg-[#111415] dark:shadow-none">
        <Socials className="hidden lg:flex" />
        <Link href="/" aria-label={t("siteName")} className="justify-self-start text-[#11693d] lg:justify-self-center dark:text-white">
          <Logo className="h-7 w-auto sm:h-8" />
        </Link>
        <div className="flex items-center justify-end gap-2">
          <LanguageSwitch className="hidden sm:inline-flex" />
          <a href={CONTACTS.phoneHref} aria-label={CONTACTS.phone} className="grid size-10 place-items-center rounded-full text-[#11693d] hover:bg-black/5 sm:hidden dark:text-[#4ade80] dark:hover:bg-white/10" data-header-call>
            <Phone size={19} />
          </a>
          <MenuDrawer />
        </div>
        </div>
      </div>
    </header>
  );
}
