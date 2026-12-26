"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { MenuIcon, Phone, XIcon } from "@/components/ui/icons";
import { useBodyLock } from "@/components/ui/useBodyLock";
import { CONTACTS } from "@/lib/contacts";
import { RequestButton } from "./ActionButtons";
import { LanguageSwitch } from "./LanguageSwitch";
import { ThemeToggle } from "./ThemeToggle";
import { Socials } from "./Socials";

export function MenuDrawer() {
  const t = useTranslations("nav");
  const tf = useTranslations("favorites");
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  // The ✕ takes the exact spot of the ☰; the sheet is wide enough to hold it on wide screens too.
  const [spot, setSpot] = useState<{ top: number; right: number; size: number; width: number } | null>(null);
  const openMenu = () => {
    const r = burger.current?.getBoundingClientRect();
    if (r) {
      const right = window.innerWidth - r.right;
      setSpot({ top: r.top, right, size: r.width, width: Math.min(window.innerWidth * 0.92, Math.max(340, right + r.width + 280)) });
    }
    setOpen(true);
  };
  const pathname = usePathname();
  useBodyLock(open);
  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        ref={burger}
        onClick={openMenu}
        aria-label={t("menu")}
        aria-expanded={open}
        className="grid size-10 place-items-center rounded-full text-[#11693d] transition-colors hover:bg-[#11693d]/10 dark:text-[#4ade80]"
      >
        <MenuIcon size={24} />
      </button>
      {mounted &&
        open &&
        createPortal(
          <div className="fixed inset-0 z-[110]" role="dialog" aria-modal="true" aria-label={t("menu")} data-place="menu">
            <div className="absolute inset-0 animate-fade-in bg-black/60" onClick={() => setOpen(false)} aria-hidden="true" />
            <div
              className="absolute inset-y-0 right-0 flex w-[min(340px,88vw)] max-w-full animate-drawer-in flex-col bg-white text-[#0b1215] shadow-2xl dark:bg-[#000000] dark:text-[#e6ecea]"
              style={{ paddingBottom: "env(safe-area-inset-bottom)", ...(spot ? { width: spot.width, paddingRight: Math.max(0, spot.right - 8) } : {}) }}
            >
              {/* The X sits exactly where the burger is: same row height and edge. */}
              <div className="h-16 shrink-0" style={{ height: spot ? spot.top + spot.size + 12 : undefined }}>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t("close")}
                  className="fixed grid size-10 place-items-center rounded-full text-[#11693d] hover:bg-[#11693d]/10 dark:text-[#4ade80]"
                  style={spot ? { top: spot.top, right: spot.right, width: spot.size, height: spot.size } : { top: 12, right: 16 }}
                >
                  <XIcon size={24} />
                </button>
              </div>
              <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-6 pb-6">
                <a href={CONTACTS.phoneHref} className="mb-3 flex items-center gap-3 text-xl font-semibold whitespace-nowrap text-[#11693d] hover:text-[#16a34a] dark:text-[#4ade80]">
                  <Phone size={20} /> {CONTACTS.phone}
                </a>
                <Link href="/" className="py-2 text-lg font-medium hover:text-[#16a34a]" onClick={() => setOpen(false)}>
                  {t("catalogue")}
                </Link>
                <Link href="/favorites" className="py-2 text-lg font-medium hover:text-[#16a34a]" onClick={() => setOpen(false)}>
                  {tf("title")}
                </Link>
                <RequestButton context="menu" className="py-2 text-left text-lg font-medium hover:text-[#16a34a]" label={t("postAnAd")} />
                <div className="mt-4 flex items-center gap-3">
                  <LanguageSwitch />
                </div>
                <div className="mt-2">
                  <ThemeToggle />
                </div>
                <div className="mt-auto flex flex-col gap-5 pt-8">
                  <Socials set="header" />
                  <p className="text-[15px] tracking-wide text-[#5b6b68] uppercase dark:text-[#93a3a0]">{t("phrase")}</p>
                </div>
              </nav>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
