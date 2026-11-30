"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Clapperboard, Sparkles } from "lucide-react";

import {
  DemoHealthBanner,
  type DemoHealthStatus,
  type DemoTelemetryChip,
} from "@/components/demos/DemoHealthBanner";
import { DemoProjectExplainer } from "@/components/demos/DemoProjectExplainer";
import { CapturePanel } from "@/components/demos/screen-to-sop/CapturePanel";
import { OutputInspector } from "@/components/demos/screen-to-sop/OutputInspector";
import { PipelineStepper } from "@/components/demos/screen-to-sop/PipelineStepper";
import { DemoTopBar } from "@/components/layout/Navbar";
import {
  API_PROXY_PREFIX,
  fetchHealth,
  fetchSamples,
  streamAnalyzeWorkflow,
} from "@/lib/demos/sop/api";
import type {
  AnalyzeWorkflowResponse,
  AutomationMode,
  ExtractedKeyframe,
  HealthResponse,
  PipelineStage,
  SampleWorkflowSummary,
} from "@/lib/demos/sop/types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";

const MAX_WARMUP_ATTEMPTS = 10;
const WARMUP_DELAY_MS = 5_000;

export default function ScreenToSopDemoPage() {
  const { lang } = useLanguage();
  const t = translations[lang].screenToSop;

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthStatus, setHealthStatus] =
    useState<DemoHealthStatus>("checking");
  const [healthError, setHealthError] = useState<string | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  const [samples, setSamples] = useState<SampleWorkflowSummary[]>([]);
  const [samplesLoading, setSamplesLoading] = useState(true);
  const samplesLoadedRef = useRef(false);

  const [isRunning, setIsRunning] = useState(false);
  const [currentStage, setCurrentStage] = useState<PipelineStage | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeWorkflowResponse | null>(null);

  const pingRunIdRef = useRef(0);
  const pingAbortRef = useRef<AbortController | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);

  const loadSamplesOnce = useCallback(async (signal?: AbortSignal) => {
    if (samplesLoadedRef.current) return;
    setSamplesLoading(true);
    try {
      const list = await fetchSamples(signal);
      setSamples(list);
      if (list.length > 0) {
        samplesLoadedRef.current = true;
      }
    } catch {
      // Handled gracefully by empty state; user can retry via Ping /health
    } finally {
      setSamplesLoading(false);
    }
  }, []);

  const checkHealthWithWarmup = useCallback(async () => {
    pingAbortRef.current?.abort();
    const controller = new AbortController();
    pingAbortRef.current = controller;
    const runId = ++pingRunIdRef.current;

    setHealthLoading(true);
    setHealthError(null);
    setHealthStatus("checking");

    for (let attempt = 1; attempt <= MAX_WARMUP_ATTEMPTS; attempt += 1) {
      if (controller.signal.aborted || pingRunIdRef.current !== runId) return;

      try {
        const data = await fetchHealth(controller.signal);
        if (controller.signal.aborted || pingRunIdRef.current !== runId) return;
        setHealth(data);
        setHealthStatus("ready");
        setHealthError(null);
        setHealthLoading(false);
        void loadSamplesOnce(controller.signal);
        return;
      } catch (err) {
        if (controller.signal.aborted || pingRunIdRef.current !== runId) return;
        const msg =
          err instanceof Error ? err.message : "Screen-to-SOP API unreachable.";

        if (attempt < MAX_WARMUP_ATTEMPTS) {
          setHealthStatus("warming");
          setHealthError(msg);
          await new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, WARMUP_DELAY_MS);
            controller.signal.addEventListener(
              "abort",
              () => {
                clearTimeout(timer);
                resolve();
              },
              { once: true }
            );
          });
        } else {
          setHealthStatus("offline");
          setHealthError(msg);
          setHealthLoading(false);
          setSamplesLoading(false);
        }
      }
    }
  }, [loadSamplesOnce]);

  useEffect(() => {
    void checkHealthWithWarmup();
    return () => {
      pingAbortRef.current?.abort();
      streamAbortRef.current?.abort();
    };
  }, [checkHealthWithWarmup]);

  const executePipeline = useCallback(
    async (payload: {
      sample_id?: string | null;
      keyframes?: Array<{
        timestamp_sec: number;
        mime_type: "image/jpeg" | "image/webp" | "image/png";
        data_base64: string;
      }> | null;
      target_mode?: AutomationMode | null;
    }) => {
      streamAbortRef.current?.abort();
      const controller = new AbortController();
      streamAbortRef.current = controller;

      setIsRunning(true);
      setRunError(null);
      setResult(null);
      setElapsedMs(null);
      setCurrentStage("extracting");
      setStatusMessage(t.startingStream);
      const startedAt = performance.now();

      try {
        const finalArtifact = await streamAnalyzeWorkflow(
          payload,
          {
            onProgress: (ev) => {
              if (controller.signal.aborted || streamAbortRef.current !== controller) {
                return;
              }
              setCurrentStage(ev.stage);
              if (ev.message) setStatusMessage(ev.message);
            },
            onComplete: () => {
              if (controller.signal.aborted || streamAbortRef.current !== controller) {
                return;
              }
              setCurrentStage("complete");
            },
          },
          controller.signal
        );
        if (controller.signal.aborted || streamAbortRef.current !== controller) {
          return;
        }
        setResult(finalArtifact);
        setCurrentStage("complete");
        setElapsedMs(Math.round(performance.now() - startedAt));
      } catch (err) {
        if (!controller.signal.aborted && streamAbortRef.current === controller) {
          setRunError(
            err instanceof Error ? err.message : "Pipeline execution failed."
          );
        }
      } finally {
        if (streamAbortRef.current === controller) {
          setIsRunning(false);
        }
      }
    },
    [t.startingStream]
  );

  const handleRunSample = useCallback(
    (sampleId: string, targetMode: AutomationMode | null) => {
      void executePipeline({ sample_id: sampleId, target_mode: targetMode });
    },
    [executePipeline]
  );

  const handleRunKeyframes = useCallback(
    (keyframes: ExtractedKeyframe[], targetMode: AutomationMode | null) => {
      void executePipeline({
        keyframes: keyframes.map((k) => ({
          timestamp_sec: k.timestamp_sec,
          mime_type: k.mime_type,
          data_base64: k.data_base64,
        })),
        target_mode: targetMode,
      });
    },
    [executePipeline]
  );

  const healthChips: DemoTelemetryChip[] = health
    ? [
        {
          id: "auth",
          label: `auth: ${health.auth_mode}`,
          icon: "shield",
          tone: "violet",
        },
        {
          id: "version",
          label: `v${health.version}`,
          icon: "tag",
          tone: "neutral",
        },
      ]
    : [];

  return (
    <div className="demo-theme-scope min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <DemoTopBar
        projectSlug="screen-to-sop-automation"
        title="Screen-to-SOP & Automation Generator"
        repoUrl="https://github.com/ApecSinlapachai/screen-to-sop-automation"
        defaultQuestion="How does Screen-to-SOP extract keyframes, sanitize secrets to .env, and verify generated scripts?"
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        {/* Studio Header Card */}
        <section className="bg-engineering-grid relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/40 bg-violet-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-[var(--accent-violet)]">
                <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.badge}</span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-[var(--foreground)] sm:text-2xl">
                {t.title}
              </h1>
              <p className="text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
                {t.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-[var(--foreground)]">
                <Sparkles
                  className="h-3.5 w-3.5 text-[var(--accent-violet)]"
                  aria-hidden="true"
                />
                12/12 Golden Eval
              </span>
              <span className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-emerald-300">
                0.00% Secret Leak
              </span>
            </div>
          </div>
        </section>

        {/* Unified Health Banner */}
        <DemoHealthBanner
          status={healthStatus}
          chips={healthChips}
          endpoint={`${API_PROXY_PREFIX}/health`}
          accent="violet"
          loading={healthLoading}
          error={healthError}
          onRetry={() => void checkHealthWithWarmup()}
        />

        {/* 3-Pillar Bilingual Project Explainer */}
        <DemoProjectExplainer explainer={t.explainer} accent="violet" />

        {/* Interactive Workbench */}
        <CapturePanel
          samples={samples}
          samplesLoading={samplesLoading}
          isRunning={isRunning}
          onRunSample={handleRunSample}
          onRunKeyframes={handleRunKeyframes}
        />

        <PipelineStepper
          currentStage={currentStage}
          statusMessage={statusMessage}
          isRunning={isRunning}
          elapsedMs={elapsedMs}
          modelUsed={result?.model_used ?? null}
          usedFallback={result?.used_fallback ?? false}
        />

        {runError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
          >
            {runError}
          </div>
        )}

        {result && <OutputInspector result={result} />}
      </main>
    </div>
  );
}
