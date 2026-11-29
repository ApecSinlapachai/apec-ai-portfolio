"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  BarChart3,
  Bot,
  ShieldAlert,
  Workflow,
} from "lucide-react";

import {
  DemoHealthBanner,
  type DemoHealthStatus,
  type DemoTelemetryChip,
} from "@/components/demos/DemoHealthBanner";
import { DemoProjectExplainer } from "@/components/demos/DemoProjectExplainer";
import { DemoTabBar, type DemoTabItem } from "@/components/demos/DemoTabBar";
import { ApprovalsQueue } from "@/components/demos/agent-ops/ApprovalsQueue";
import { BenchmarkScorecard } from "@/components/demos/agent-ops/BenchmarkScorecard";
import { DlqPanel } from "@/components/demos/agent-ops/DlqPanel";
import { WorkflowSandbox } from "@/components/demos/agent-ops/WorkflowSandbox";
import { DemoTopBar } from "@/components/layout/Navbar";
import {
  API_PROXY_PREFIX,
  ApiError,
  fetchBenchmark,
  fetchHealth,
  listApprovals,
  listDlqJobs,
  listRuns,
} from "@/lib/demos/agent/api";
import type {
  ApprovalResponse,
  BenchmarkReport,
  DLQJobResponse,
  HealthResponse,
  RunResponse,
} from "@/lib/demos/agent/types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";

type TabId = "sandbox" | "approvals" | "dlq" | "benchmark";

type HealthErrorState =
  | { type: "retrying"; attempt: number }
  | { type: "offline" }
  | null;

type BenchmarkErrorState =
  | { type: "message"; message: string }
  | { type: "fallback" }
  | null;

const HEALTH_RETRY_INTERVAL_MS = 5_000;
const HEALTH_MAX_ATTEMPTS = 10;

export default function AgentOpsDemoPage() {
  const { lang } = useLanguage();
  const t = translations[lang].agentOps;
  const healthT = translations[lang].demoHealth;

  const tabsId = useId();
  const [activeTab, setActiveTab] = useState<TabId>("sandbox");
  const [visitedTabs, setVisitedTabs] = useState<Set<TabId>>(
    () => new Set(["sandbox"]),
  );

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthErrorState, setHealthErrorState] =
    useState<HealthErrorState>(null);
  const [wakingUp, setWakingUp] = useState(false);

  const [runs, setRuns] = useState<RunResponse[]>([]);
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [dlqJobs, setDlqJobs] = useState<DLQJobResponse[]>([]);
  const [operationalError, setOperationalError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  const [benchmark, setBenchmark] = useState<BenchmarkReport | null>(null);
  const [benchmarkLoading, setBenchmarkLoading] = useState(false);
  const [benchmarkErrorState, setBenchmarkErrorState] =
    useState<BenchmarkErrorState>(null);

  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingAbortRef = useRef<AbortController | null>(null);
  const pingRunIdRef = useRef(0);
  const mountedRef = useRef(true);

  const handleTabChange = useCallback((nextTab: TabId) => {
    setActiveTab(nextTab);
    setVisitedTabs((prev) => {
      if (prev.has(nextTab)) return prev;
      const next = new Set(prev);
      next.add(nextTab);
      return next;
    });
  }, []);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const loadOperationalData = useCallback(async (signal?: AbortSignal) => {
    if (!mountedRef.current) return;
    setDataLoading(true);
    setOperationalError(null);
    try {
      const [runsRes, approvalsRes, dlqRes] = await Promise.all([
        listRuns(undefined, 25, signal),
        listApprovals(undefined, 50, signal),
        listDlqJobs(undefined, 50, signal),
      ]);
      if (!mountedRef.current || signal?.aborted) return;
      setRuns(runsRes);
      setApprovals(approvalsRes);
      setDlqJobs(dlqRes);
      setOperationalError(null);
    } catch (err) {
      if (!mountedRef.current || signal?.aborted) return;
      setOperationalError(
        err instanceof ApiError
          ? err.detail
          : err instanceof Error
            ? err.message
            : "Failed to load operational queues.",
      );
    } finally {
      if (mountedRef.current && !signal?.aborted) {
        setDataLoading(false);
      }
    }
  }, []);

  const loadBenchmark = useCallback(async (signal?: AbortSignal) => {
    if (!mountedRef.current) return;
    setBenchmarkLoading(true);
    try {
      const report = await fetchBenchmark(signal);
      if (!mountedRef.current || signal?.aborted) return;
      setBenchmark(report);
      setBenchmarkErrorState(null);
    } catch (err) {
      if (!mountedRef.current || signal?.aborted) return;
      if (err instanceof ApiError) {
        setBenchmarkErrorState({ type: "message", message: err.detail });
      } else if (err instanceof Error && err.message) {
        setBenchmarkErrorState({ type: "message", message: err.message });
      } else {
        setBenchmarkErrorState({ type: "fallback" });
      }
    } finally {
      if (mountedRef.current && !signal?.aborted) {
        setBenchmarkLoading(false);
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
    setWakingUp(false);
    setHealthErrorState(null);

    async function attemptPing(attempt: number) {
      if (!mountedRef.current || runId !== pingRunIdRef.current) return;
      setHealthLoading(true);
      if (attempt === 0) {
        setWakingUp(false);
      }

      try {
        const res = await fetchHealth(controller.signal);
        if (
          controller.signal.aborted ||
          !mountedRef.current ||
          runId !== pingRunIdRef.current
        ) {
          return;
        }

        setHealth(res);
        setWakingUp(false);
        setHealthErrorState(null);
        setHealthLoading(false);

        if (res.database === "connected") {
          await Promise.all([
            loadOperationalData(controller.signal),
            loadBenchmark(controller.signal),
          ]);
        } else {
          await loadBenchmark(controller.signal);
        }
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
        const nextAttempt = attempt + 1;
        setWakingUp(true);
        setHealthErrorState({ type: "retrying", attempt: nextAttempt });
        setHealthLoading(false);
        retryTimerRef.current = setTimeout(() => {
          retryTimerRef.current = null;
          void attemptPing(nextAttempt);
        }, HEALTH_RETRY_INTERVAL_MS);
      } else {
        setWakingUp(false);
        setHealthErrorState({ type: "offline" });
        setHealthLoading(false);
      }
    }

    void attemptPing(0);
  }, [clearRetryTimer, loadBenchmark, loadOperationalData]);

  useEffect(() => {
    mountedRef.current = true;
    startHealthCheck();
    return () => {
      mountedRef.current = false;
      pingRunIdRef.current += 1;
      pingAbortRef.current?.abort();
      clearRetryTimer();
    };
  }, [clearRetryTimer, startHealthCheck]);

  const healthError =
    healthErrorState?.type === "retrying"
      ? `${healthT.waitingApiPrefix} ${API_PROXY_PREFIX} (${healthT.retryLabel} ${healthErrorState.attempt}/${HEALTH_MAX_ATTEMPTS})...`
      : healthErrorState?.type === "offline"
        ? `${healthT.offlineApiPrefix} ${API_PROXY_PREFIX} (${HEALTH_MAX_ATTEMPTS} ${healthT.offlineRetriesSuffix}).`
        : null;

  const benchmarkError =
    benchmarkErrorState?.type === "message"
      ? benchmarkErrorState.message
      : benchmarkErrorState?.type === "fallback"
        ? t.benchmarkLoadError
        : null;

  const isOk = health?.status === "ok" && health?.database === "connected";
  const healthStatus: DemoHealthStatus = wakingUp
    ? "warming"
    : healthLoading
      ? "checking"
      : isOk
        ? "ready"
        : health
          ? "degraded"
          : "offline";

  const healthChips: DemoTelemetryChip[] = health
    ? [
        {
          id: "auth-mode",
          label: `auth: ${health.auth_mode}`,
          icon: "shield",
          tone: "cyan",
        },
        {
          id: "fast-model",
          label: `FAST: ${health.fast_model}`,
          icon: "cpu",
          tone: "emerald",
        },
        {
          id: "complex-model",
          label: `COMPLEX: ${health.complex_model}`,
          icon: "cpu",
          tone: "sky",
        },
      ]
    : [];

  const pendingApprovalsCount = approvals.filter(
    (a) => a.status === "PENDING",
  ).length;
  const openDlqCount = dlqJobs.filter((j) => j.status === "OPEN").length;

  const tabs: DemoTabItem<TabId>[] = [
    {
      id: "sandbox",
      label: t.tabs.sandbox,
      icon: <Workflow className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: "approvals",
      label: t.tabs.approvals,
      icon: <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />,
      badge: pendingApprovalsCount,
      badgeTone: "amber",
    },
    {
      id: "dlq",
      label: t.tabs.dlq,
      icon: <AlertOctagon className="h-4 w-4 shrink-0" aria-hidden="true" />,
      badge: openDlqCount,
      badgeTone: "rose",
    },
    {
      id: "benchmark",
      label: t.tabs.benchmark,
      icon: <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
  ];

  return (
    <div className="demo-theme-scope min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <DemoTopBar
        projectSlug="production-ai-agent-ops"
        title={t.topBarTitle}
        repoUrl="https://github.com/ApecSinlapachai/production-ai-agent-ops"
        defaultQuestion={t.topBarDefaultQuestion}
      />

      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <header className="bg-engineering-grid relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/15">
              <Bot className="h-5 w-5 text-cyan-300" aria-hidden="true" />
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
          statusDetail={health && !isOk ? health.database : undefined}
          chips={healthChips}
          endpoint={API_PROXY_PREFIX}
          accent="cyan"
          loading={healthLoading}
          error={healthError}
          onRetry={startHealthCheck}
        />

        {operationalError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{operationalError}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadOperationalData()}
              disabled={dataLoading}
              className="cursor-pointer rounded-lg border border-rose-500/50 bg-rose-500/15 px-2.5 py-1 font-medium text-rose-200 hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Retry
            </button>
          </div>
        )}

        <DemoProjectExplainer explainer={t.explainer} accent="emerald" />

        <DemoTabBar
          tabs={tabs}
          activeTab={activeTab}
          onChange={handleTabChange}
          accent="cyan"
          ariaLabel={t.headerTitle}
          idPrefix={tabsId}
        />

        <div>
          <div
            role="tabpanel"
            id={`${tabsId}-panel-sandbox`}
            aria-labelledby={`${tabsId}-tab-sandbox`}
            hidden={activeTab !== "sandbox"}
            className={activeTab === "sandbox" ? undefined : "hidden"}
          >
            {visitedTabs.has("sandbox") && (
              <WorkflowSandbox
                recentRuns={runs}
                onRunCompleted={() => void loadOperationalData()}
                onNavigateTab={handleTabChange}
              />
            )}
          </div>

          <div
            role="tabpanel"
            id={`${tabsId}-panel-approvals`}
            aria-labelledby={`${tabsId}-tab-approvals`}
            hidden={activeTab !== "approvals"}
            className={activeTab === "approvals" ? undefined : "hidden"}
          >
            {visitedTabs.has("approvals") && (
              <ApprovalsQueue
                approvals={approvals}
                loading={dataLoading}
                onRefresh={() => void loadOperationalData()}
              />
            )}
          </div>

          <div
            role="tabpanel"
            id={`${tabsId}-panel-dlq`}
            aria-labelledby={`${tabsId}-tab-dlq`}
            hidden={activeTab !== "dlq"}
            className={activeTab === "dlq" ? undefined : "hidden"}
          >
            {visitedTabs.has("dlq") && (
              <DlqPanel
                jobs={dlqJobs}
                loading={dataLoading}
                onRefresh={() => void loadOperationalData()}
              />
            )}
          </div>

          <div
            role="tabpanel"
            id={`${tabsId}-panel-benchmark`}
            aria-labelledby={`${tabsId}-tab-benchmark`}
            hidden={activeTab !== "benchmark"}
            className={activeTab === "benchmark" ? undefined : "hidden"}
          >
            {visitedTabs.has("benchmark") && (
              <BenchmarkScorecard
                report={benchmark}
                loading={benchmarkLoading}
                error={benchmarkError}
                onRefresh={() => void loadBenchmark()}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
