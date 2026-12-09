"use client";

import { Activity, CheckCircle2, Circle, Cpu, Loader2, ShieldAlert } from "lucide-react";

import type { PipelineStage } from "@/lib/demos/sop/types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";

interface PipelineStepperProps {
  currentStage: PipelineStage | null;
  statusMessage: string | null;
  isRunning: boolean;
  elapsedMs: number | null;
  modelUsed: string | null;
  usedFallback: boolean;
}

const STAGE_ORDER: PipelineStage[] = [
  "extracting",
  "sanitizing",
  "composing_sop",
  "synthesizing_script",
];

export function PipelineStepper({
  currentStage,
  statusMessage,
  isRunning,
  elapsedMs,
  modelUsed,
  usedFallback,
}: PipelineStepperProps) {
  const { lang } = useLanguage();
  const t = translations[lang].screenToSop;

  const stageLabels: Record<PipelineStage, string> = {
    extracting: t.stageExtracting,
    sanitizing: t.stageSanitizing,
    composing_sop: t.stageComposingSop,
    synthesizing_script: t.stageVerifyingScript,
    complete: t.stageComplete,
  };

  const activeIdx =
    currentStage === "complete"
      ? STAGE_ORDER.length
      : currentStage
        ? STAGE_ORDER.indexOf(currentStage)
        : -1;

  return (
    <section
      aria-label={t.pipelineTitle}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity
            className="h-4 w-4 shrink-0 text-[var(--accent-violet)]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-[var(--foreground)]">
            {t.pipelineTitle}
          </h2>
          {isRunning && (
            <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/40 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--accent-violet)]">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              SSE LIVE
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
          {modelUsed && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-[var(--foreground)]">
              <Cpu className="h-3 w-3 text-[var(--accent-violet)]" aria-hidden="true" />
              {modelUsed}
            </span>
          )}
          {usedFallback && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-amber-300">
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              {t.fallbackBadge}
            </span>
          )}
          {elapsedMs !== null && (
            <span className="rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-[var(--muted)]">
              {(elapsedMs / 1000).toFixed(2)}s
            </span>
          )}
        </div>
      </div>

      <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STAGE_ORDER.map((stage, idx) => {
          const done = activeIdx > idx;
          const active = isRunning && activeIdx === idx;
          return (
            <li
              key={stage}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                done
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : active
                    ? "border-violet-500/50 bg-violet-500/10 text-[var(--accent-violet)]"
                    : "border-[var(--border)] bg-[var(--background)] text-[var(--muted)]"
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : active ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 opacity-50" aria-hidden="true" />
              )}
              <span className="truncate">{stageLabels[stage]}</span>
            </li>
          );
        })}
      </ol>

      {statusMessage && (
        <p aria-live="polite" className="mt-2.5 text-xs text-[var(--muted)]">
          {statusMessage}
        </p>
      )}
    </section>
  );
}
