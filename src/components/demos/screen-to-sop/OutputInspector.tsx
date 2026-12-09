"use client";

import { useId, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileText,
  GitBranch,
  KeyRound,
  ListOrdered,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { DemoTabBar, type DemoTabItem } from "@/components/demos/DemoTabBar";
import type { AnalyzeWorkflowResponse } from "@/lib/demos/sop/types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";
import { MermaidDiagram } from "./MermaidDiagram";

interface OutputInspectorProps {
  result: AnalyzeWorkflowResponse;
}

type OutputTab = "sop" | "flowchart" | "script" | "secrets" | "steps";

export function OutputInspector({ result }: OutputInspectorProps) {
  const { lang } = useLanguage();
  const t = translations[lang].screenToSop;

  const outputTabsId = useId();
  const [activeTab, setActiveTab] = useState<OutputTab>("sop");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const verification = result.script.verification;

  const tabs: DemoTabItem<OutputTab>[] = [
    {
      id: "sop",
      label: t.tabSopDoc,
      icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: "flowchart",
      label: t.tabFlowchart,
      icon: <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: "script",
      label: t.tabScript,
      icon: <Code2 className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: "secrets",
      label: t.tabSecrets,
      icon: <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />,
      badge: result.sanitization.findings.length,
      badgeTone: "amber",
    },
    {
      id: "steps",
      label: t.tabSteps,
      icon: <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />,
      badge: result.workflow.steps.length,
      badgeTone: "violet",
    },
  ];

  async function handleCopy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  function handleDownload(filename: string, content: string, mime = "text/plain") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const hasSecretLeaks = verification.hardcoded_secret_count > 0;
  const hasForbiddenOps = verification.forbidden_ops_detected.length > 0;

  return (
    <section
      aria-label={t.outputTitle}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      {/* Verification Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--foreground)] sm:text-base">
            {result.workflow.workflow_title}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            {result.workflow.goal_summary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium ${
              hasSecretLeaks
                ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
            }`}
          >
            {hasSecretLeaks ? (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {verification.hardcoded_secret_count} {t.hardcodedSecretsBadge}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium ${
              hasForbiddenOps
                ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
            }`}
          >
            {hasForbiddenOps ? (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {verification.forbidden_ops_detected.length} {t.forbiddenOpsBadge}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-medium ${
              verification.overall_passed
                ? "border-violet-500/40 bg-violet-500/10 text-[var(--accent-violet)]"
                : "border-amber-500/40 bg-amber-500/10 text-amber-300"
            }`}
          >
            {verification.overall_passed ? t.verifiedPassed : t.verifiedWarning}
          </span>
        </div>
      </div>

      <DemoTabBar
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        accent="violet"
        ariaLabel={t.outputTitle}
        idPrefix={outputTabsId}
      />

      <div
        role="tabpanel"
        id={`${outputTabsId}-panel-${activeTab}`}
        aria-labelledby={`${outputTabsId}-tab-${activeTab}`}
        className="mt-4"
      >
        {activeTab === "sop" && (
          <div className="space-y-3">
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => handleCopy("sop", result.sop.markdown)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                {copiedKey === "sop" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedKey === "sop" ? t.copied : t.copy}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownload("SOP.md", result.sop.markdown, "text/markdown")
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.download} .md</span>
              </button>
            </div>

            <div className="sop-markdown rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-4 sm:p-5">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {children}
                    </a>
                  ),
                  table: ({ children }) => (
                    <div className="overflow-x-auto">
                      <table>{children}</table>
                    </div>
                  ),
                }}
              >
                {result.sop.markdown}
              </ReactMarkdown>
            </div>
          </div>
        )}

        {activeTab === "flowchart" && (
          <MermaidDiagram chart={result.sop.mermaid_flowchart} />
        )}

        {activeTab === "script" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium text-[var(--muted)]">
                {result.script.filename} · {result.script.automation_mode} (
                {result.script.repair_attempts} {t.repairsUnit})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy("script", result.script.script_content)
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                >
                  {copiedKey === "script" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === "script" ? t.copied : t.copy}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleDownload(
                      result.script.filename,
                      result.script.script_content
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t.download}</span>
                </button>
              </div>
            </div>
            <pre className="max-h-[520px] overflow-auto rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 font-mono text-xs leading-relaxed text-[var(--foreground)]">
              <code>{result.script.script_content}</code>
            </pre>
          </div>
        )}

        {activeTab === "secrets" && (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] bg-[var(--background)] font-semibold text-[var(--muted)]">
                  <tr>
                    <th className="px-3 py-2">{t.tableStep}</th>
                    <th className="px-3 py-2">{t.tableCategory}</th>
                    <th className="px-3 py-2">{t.tableEnvVar}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {result.sanitization.findings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-3 py-3 text-center text-[var(--muted)]"
                      >
                        {t.noSecretsDetected}
                      </td>
                    </tr>
                  ) : (
                    result.sanitization.findings.map((finding, idx) => (
                      <tr key={`${finding.env_var_name}-${idx}`}>
                        <td className="px-3 py-2 font-mono tabular-nums">
                          #{finding.step_number}
                        </td>
                        <td className="px-3 py-2 font-mono text-amber-300">
                          {finding.category}
                        </td>
                        <td className="px-3 py-2 font-mono text-[var(--accent-violet)]">
                          {finding.env_var_name}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[var(--foreground)]">
                  .env.example
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy("env", result.sanitization.env_example)
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                >
                  {copiedKey === "env" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === "env" ? t.copied : t.copy}</span>
                </button>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 font-mono text-xs text-[var(--foreground)]">
                <code>{result.sanitization.env_example}</code>
              </pre>
            </div>
          </div>
        )}

        {activeTab === "steps" && (
          <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--background)] font-semibold text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">{t.tableAction}</th>
                  <th className="px-3 py-2">{t.tableUiTarget}</th>
                  <th className="px-3 py-2">{t.tableExpectedResult}</th>
                  <th className="px-3 py-2">{t.tableRisk}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {result.workflow.steps.map((step) => (
                  <tr key={step.step_number}>
                    <td className="px-3 py-2 font-mono tabular-nums">
                      {step.step_number}
                    </td>
                    <td className="px-3 py-2 font-mono text-[var(--accent-violet)]">
                      {step.action_type}
                    </td>
                    <td className="px-3 py-2 font-medium text-[var(--foreground)]">
                      {step.ui_target}
                    </td>
                    <td className="px-3 py-2 text-[var(--muted)]">
                      {step.expected_result}
                    </td>
                    <td className="px-3 py-2 font-mono">{step.risk_level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
