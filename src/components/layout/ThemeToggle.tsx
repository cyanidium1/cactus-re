"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Moon, Sun } from "@/components/ui/icons";

/** Dark is the default (as on the old site); the choice is remembered. */
export function ThemeToggle() {
  const t = useTranslations("nav");
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {}
  }

  return (
    <button type="button" onClick={toggle} className="btn btn-ghost -ml-3 justify-start px-3" aria-pressed={!dark}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
      <span className="font-medium">{dark ? t("themeLight") : t("themeDark")}</span>
    </button>
  );
}
