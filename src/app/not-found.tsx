"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, FileSearch, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";

export default function NotFound() {
  const { lang } = useLanguage();
  const t = translations[lang].notFound;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-3xl items-center px-4 py-12 sm:px-6">
      <section className="bg-engineering-grid w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--background)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
            <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>HTTP {t.code}</span>
          </span>
          <span className="rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 font-mono text-xs text-[var(--muted)]">
            {t.badge}
          </span>
        </div>

        <h1 className="mt-5 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          {t.title}
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
          {t.description}
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.backHome}</span>
          </Link>
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--background)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>{t.openChat}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
