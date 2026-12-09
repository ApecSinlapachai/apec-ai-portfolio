"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Clapperboard, Sparkles, Video } from "lucide-react";

import {
  DemoHealthBanner,
  type DemoHealthStatus,
  type DemoTelemetryChip,
} from "@/components/demos/DemoHealthBanner";
import { DemoProjectExplainer } from "@/components/demos/DemoProjectExplainer";
import { DemoTabBar, type DemoTabItem } from "@/components/demos/DemoTabBar";
import {
  CapturePanel,
  type CaptureTab,
} from "@/components/demos/screen-to-sop/CapturePanel";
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

type HealthErrorState =
  | { type: "retrying"; attempt: number }
  | { type: "offline" }
  | null;

const HEALTH_MAX_ATTEMPTS = 10;
const HEALTH_RETRY_INTERVAL_MS = 5_000;

export default function ScreenToSopDemoPage() {
  const { lang } = useLanguage();
  const t = translations[lang].screenToSop;
  const healthT = translations[lang].demoHealth;

  const tabsId = useId();
  const [activeTab, setActiveTab] = useState<CaptureTab>("samples");
  const [extractedKeyframeCount, setExtractedKeyframeCount] = useState(0);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthStatus, setHealthStatus] =
    useState<DemoHealthStatus>("checking");
  const [healthErrorState, setHealthErrorState] =
    useState<HealthErrorState>(null);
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

  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingRunIdRef = useRef(0);
  const pingAbortRef = useRef<AbortController | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const loadSamplesOnce = useCallback(async (signal?: AbortSignal) => {
    if (samplesLoadedRef.current || !mountedRef.current) return;
    setSamplesLoading(true);
    try {
      const list = await fetchSamples(signal);
      if (!mountedRef.current || signal?.aborted) return;
      setSamples(list);
      if (list.length > 0) {
        samplesLoadedRef.current = true;
      }
    } catch {
      // Handled gracefully by empty state; user can retry via Ping /health
    } finally {
      if (mountedRef.current && !signal?.aborted) {
        setSamplesLoading(false);
      }
    }
  }, []);

  const startHealthCheck = useCallback(() => {
    clearRetryTimer();
    pingAbortRef.current?.abort();
    const controller = new AbortController();
    pingAbortRef.current = controller;

    pingRunIdRef.current += 1;
    const runId = pingRunIdRef.current;

    setHealthLoading(true);
    setHealthStatus("checking");
    setHealthErrorState(null);

    async function attemptPing(attempt: number) {
      if (!mountedRef.current || runId !== pingRunIdRef.current) return;
      setHealthLoading(true);
      try {
        const data = await fetchHealth(controller.signal);
        if (
          controller.signal.aborted ||
          !mountedRef.current ||
          runId !== pingRunIdRef.current
        ) {
          return;
        }
        setHealth(data);
        setHealthStatus("ready");
        setHealthErrorState(null);
        setHealthLoading(false);
        void loadSamplesOnce(controller.signal);
        return;
      } catch {
        if (
          controller.signal.aborted ||
          !mountedRef.current ||
          runId !== pingRunIdRef.current
        ) {
          return;
        }
        setHealth(null);
      }

      if (attempt < HEALTH_MAX_ATTEMPTS) {
        setHealthStatus("warming");
        setHealthErrorState({ type: "retrying", attempt });
        setHealthLoading(false);
        retryTimerRef.current = setTimeout(() => {
          retryTimerRef.current = null;
          void attemptPing(attempt + 1);
        }, HEALTH_RETRY_INTERVAL_MS);
        return;
      }

      setHealthStatus("offline");
      setHealthErrorState({ type: "offline" });
      setHealthLoading(false);
      setSamplesLoading(false);
    }

    void attemptPing(1);
  }, [clearRetryTimer, loadSamplesOnce]);

  useEffect(() => {
    mountedRef.current = true;
    startHealthCheck();
    return () => {
      mountedRef.current = false;
      pingRunIdRef.current += 1;
      pingAbortRef.current?.abort();
      streamAbortRef.current?.abort();
      clearRetryTimer();
    };
  }, [clearRetryTimer, startHealthCheck]);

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
              if (
                controller.signal.aborted ||
                streamAbortRef.current !== controller
              ) {
                return;
              }
              setCurrentStage(ev.stage);
              if (ev.message) setStatusMessage(ev.message);
            },
            onComplete: () => {
              if (
                controller.signal.aborted ||
                streamAbortRef.current !== controller
              ) {
                return;
              }
              setCurrentStage("complete");
            },
          },
          controller.signal
        );
        if (
          controller.signal.aborted ||
          streamAbortRef.current !== controller
        ) {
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

  const healthError =
    healthErrorState?.type === "retrying"
      ? `${healthT.waitingApiPrefix} ${API_PROXY_PREFIX} (${healthT.retryLabel} ${healthErrorState.attempt}/${HEALTH_MAX_ATTEMPTS})...`
      : healthErrorState?.type === "offline"
        ? `${healthT.offlineApiPrefix} ${API_PROXY_PREFIX} (${HEALTH_MAX_ATTEMPTS} ${healthT.offlineRetriesSuffix}).`
        : null;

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
          tone: "indigo",
        },
        {
          id: "pipeline",
          label: "SSE • Gemini Vision",
          icon: "cpu",
          tone: "emerald",
        },
      ]
    : [];

  const tabs: DemoTabItem<CaptureTab>[] = [
    {
      id: "samples",
      label: t.tabSamples,
      icon: <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: "capture",
      label: t.tabCapture,
      icon: <Video className="h-4 w-4 shrink-0" aria-hidden="true" />,
      badge: extractedKeyframeCount,
      badgeTone: "violet",
    },
  ];

  return (
    <div className="demo-theme-scope min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <DemoTopBar
        projectSlug="screen-to-sop-automation"
        title={t.topBarTitle}
        repoUrl="https://github.com/ApecSinlapachai/screen-to-sop-automation"
        defaultQuestion={t.topBarDefaultQuestion}
      />

      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <header className="bg-engineering-grid relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-500/40 bg-violet-500/15">
              <Clapperboard
                className="h-5 w-5 text-violet-400"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-[var(--foreground)] sm:text-2xl">
                {t.headerTitle}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
                {t.headerSubtitle}
              </p>
            </div>
          </div>
        </header>

        <DemoHealthBanner
          status={healthStatus}
          readyLabel={healthT.onlineSseReady}
          chips={healthChips}
          endpoint={API_PROXY_PREFIX}
          accent="violet"
          loading={healthLoading}
          error={healthError}
          onRetry={startHealthCheck}
        />

        <DemoProjectExplainer explainer={t.explainer} accent="violet" />

        <DemoTabBar
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
          accent="violet"
          ariaLabel={t.headerTitle}
          idPrefix={tabsId}
        />

        <div className="space-y-5">
          <div
            role="tabpanel"
            id={`${tabsId}-panel-${activeTab}`}
            aria-labelledby={`${tabsId}-tab-${activeTab}`}
          >
            <CapturePanel
              activeTab={activeTab}
              samples={samples}
              samplesLoading={samplesLoading}
              isRunning={isRunning}
              onRunSample={handleRunSample}
              onRunKeyframes={handleRunKeyframes}
              onKeyframeCountChange={setExtractedKeyframeCount}
            />
          </div>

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
              className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-rose-400"
                aria-hidden="true"
              />
              <span>{runError}</span>
            </div>
          )}

          {result && <OutputInspector result={result} />}
        </div>
      </div>
    </div>
  );
}
