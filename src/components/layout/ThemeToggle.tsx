"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";

export default function ThemeToggle() {
  const { lang } = useLanguage();
  const t = translations[lang].nav;
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const isLight = document.documentElement.classList.contains("light");
    setTheme(isLight ? "light" : "dark");
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (next === "light") {
      document.documentElement.classList.add("light");
    } else {
      document.documentElement.classList.remove("light");
    }
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem("apec-portfolio-theme", next);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  const ariaLabel = theme === "dark" ? t.switchToLightAria : t.switchToDarkAria;
  const title = theme === "dark" ? t.switchToLightTitle : t.switchToDarkTitle;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={ariaLabel}
      title={title}
      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
