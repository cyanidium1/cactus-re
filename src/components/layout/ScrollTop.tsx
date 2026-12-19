"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { ArrowUp } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export function ScrollTop() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [deep, setDeep] = useState(false);
  const [footer, setFooter] = useState(false);
  useEffect(() => {
    const on = () => setDeep(window.scrollY > window.innerHeight * 2);
    on();
    window.addEventListener("scroll", on, { passive: true });
    const f = document.querySelector("footer");
    const io = f ? new IntersectionObserver(([e]) => setFooter(e.isIntersecting)) : null;
    if (f) io!.observe(f);
    return () => {
      window.removeEventListener("scroll", on);
      io?.disconnect();
    };
  }, [pathname]);
  // the listing page has its own contact bar; the footer has its own links
  const show = deep && !footer && !pathname.includes("/property/");
  return (
    <button
      type="button"
      aria-label={t("up")}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={cn(
        "fixed right-4 z-40 grid size-11 place-items-center rounded-full bg-[#11693d] text-white shadow-lg transition-[opacity,transform] duration-200 hover:bg-[#15803d] sm:right-6",
        "bottom-[calc(1rem+env(safe-area-inset-bottom)+var(--sticky-bar,0px))]",
        show ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      <ArrowUp size={20} />
    </button>
  );
}
