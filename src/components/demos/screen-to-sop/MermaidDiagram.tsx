"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Eye,
  KeyRound,
  PlayCircle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";

interface MermaidDiagramProps {
  chart: string;
}

interface ParsedNode {
  id: string;
  kind: "start" | "step" | "end";
  stepNumber?: string;
  actionType?: string;
  label: string;
  hasEnv: boolean;
}

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 1.6;
const ZOOM_STEP = 0.15;

function parseMermaidFlowchart(chart: string): ParsedNode[] {
  const nodes: ParsedNode[] = [];
  const seenIds = new Set<string>();

  for (const rawLine of chart.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("flowchart") || line.includes("-->")) {
      continue;
    }

    const terminalMatch = line.match(/^([A-Za-z0-9_]+)\(\["(.+?)"\]\)$/);
    if (terminalMatch) {
      const [, id, rawLabel] = terminalMatch;
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      nodes.push({
        id,
        kind: id.toLowerCase() === "start" ? "start" : "end",
        label: rawLabel.trim(),
        hasEnv: false,
      });
      continue;
    }

    const stepMatch = line.match(/^([A-Za-z0-9_]+)\["(.+?)"\]$/);
    if (stepMatch) {
      const [, id, rawLabel] = stepMatch;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      let working = rawLabel.trim();
      const hasEnv = /\s*(?:\(ENV\)|\[ENV\])\s*$/i.test(working);
      working = working.replace(/\s*(?:\(ENV\)|\[ENV\])\s*$/i, "").trim();

      let stepNumber: string | undefined;
      const numMatch = working.match(/^(\d+)\.\s*(.+)$/);
      if (numMatch) {
        stepNumber = numMatch[1];
        working = numMatch[2].trim();
      }

      let actionType: string | undefined;
      const actionMatch = working.match(/^([A-Z_]+):\s*(.+)$/);
      if (actionMatch) {
        actionType = actionMatch[1];
        working = actionMatch[2].trim();
      }

      nodes.push({
        id,
        kind: "step",
        stepNumber,
        actionType,
        label: working,
        hasEnv,
      });
    }
  }

  return nodes;
}

export function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const { lang } = useLanguage();
  const t = translations[lang].screenToSop;

  const [showSource, setShowSource] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);

  const nodes = parseMermaidFlowchart(chart);
  const fallbackToSource = nodes.length === 0;

  async function handleCopyMermaid() {
    try {
      await navigator.clipboard.writeText(chart);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-3.5 py-2.5">
        <span className="text-xs font-semibold text-[var(--foreground)]">
          {t.flowchartTitle}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {!showSource && !fallbackToSource && (
            <div className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--background)] p-0.5">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) =>
                    Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2)))
                  )
                }
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out flowchart"
                title="Zoom out"
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Reset zoom to 100%"
                className="cursor-pointer rounded px-1.5 font-mono text-[11px] font-medium text-[var(--foreground)] tabular-nums hover:text-[var(--accent-violet)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) =>
                    Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2)))
                  )
                }
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in flowchart"
                title="Zoom in"
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopyMermaid}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                {t.copied}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                {t.copy}
              </>
            )}
          </button>

          {!fallbackToSource && (
            <button
              type="button"
              onClick={() => setShowSource((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              {showSource ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  {t.viewDiagram}
                </>
              ) : (
                <>
                  <Code2 className="h-3.5 w-3.5" />
                  {t.viewSource}
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {showSource || fallbackToSource ? (
        <div className="p-3.5">
          <pre className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-xs text-[var(--foreground)]">
            <code>{chart}</code>
          </pre>
        </div>
      ) : (
        <div className="max-h-[540px] overflow-auto bg-[var(--background)]/60 p-5">
          <ol
            aria-label={t.flowchartTitle}
            className="mx-auto flex w-full max-w-lg flex-col items-center"
            style={{ zoom }}
          >
            {nodes.map((node, index) => (
              <li
                key={node.id}
                className="flex w-full flex-col items-center"
              >
                {index > 0 && (
                  <div
                    aria-hidden="true"
                    className="flex h-6 flex-col items-center justify-center text-[var(--muted)]"
                  >
                    <svg
                      width="14"
                      height="24"
                      viewBox="0 0 14 24"
                      fill="none"
                      className="overflow-visible"
                    >
                      <line
                        x1="7"
                        y1="0"
                        x2="7"
                        y2="19"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M3 15.5L7 20.5L11 15.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                )}

                {node.kind === "start" && (
                  <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-violet-500/40 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold text-[var(--accent-violet)] shadow-xs">
                    <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{node.label}</span>
                  </div>
                )}

                {node.kind === "step" && (
                  <div className="flex w-full max-w-md items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-xs">
                    {node.stepNumber && (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--background)] font-mono text-[11px] font-semibold text-[var(--foreground)] tabular-nums">
                        {node.stepNumber}
                      </span>
                    )}

                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                      {node.actionType && (
                        <span className="shrink-0 rounded border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-[var(--accent-violet)]">
                          {node.actionType}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 break-words text-xs font-medium leading-snug text-[var(--foreground)]">
                        {node.label}
                      </span>
                    </div>

                    {node.hasEnv && (
                      <span
                        title="Parameterized via environment variable"
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300"
                      >
                        <KeyRound className="h-2.5 w-2.5" />
                        ENV
                      </span>
                    )}
                  </div>
                )}

                {node.kind === "end" && (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-300 shadow-xs">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{node.label}</span>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
