import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/ui/Logo";
import { Socials } from "./Socials";
import { MenuDrawer } from "./MenuDrawer";
import { LanguageSwitch } from "./LanguageSwitch";
import { HeaderFavorites } from "./HeaderFavorites";
import { Phone } from "@/components/ui/icons";
import { CONTACTS } from "@/lib/contacts";

export async function Header() {
  const t = await getTranslations("meta");
  return (
    <header
      className="pointer-events-none sticky top-0 z-50 pb-2"
      data-place="header"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 0.5rem)" }}
    >
      {/* Floating glass bar: no strip around it, the page scrolls under a translucent dark pill.
          The blur sits on the pill (a child), never on the sticky header itself (iPhone Safari);
          browsers without backdrop-filter get an almost solid pill instead. */}
      <div className="container-x">
        <div className="pointer-events-auto grid h-14 grid-cols-[1fr_auto] items-center gap-3 rounded-full border border-black/[0.06] bg-white/95 pr-2 pl-5 shadow-[0_10px_30px_-14px_rgb(0_0_0/0.45)] lg:grid-cols-[1fr_auto_1fr] lg:pl-3 supports-[backdrop-filter]:bg-white/70 supports-[backdrop-filter]:backdrop-blur-xl supports-[backdrop-filter]:backdrop-saturate-150 dark:border-white/[0.1] dark:bg-[#111415]/95 dark:supports-[backdrop-filter]:bg-[#111415]/55">
        <Socials className="hidden lg:flex" />
        <Link href="/" aria-label={t("siteName")} className="justify-self-start text-[#11693d] lg:justify-self-center dark:text-white">
          <Logo className="h-7 w-auto sm:h-8" />
        </Link>
        <div className="flex items-center justify-end gap-1 sm:gap-2">
          <LanguageSwitch className="hidden sm:inline-flex" />
          <HeaderFavorites />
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
