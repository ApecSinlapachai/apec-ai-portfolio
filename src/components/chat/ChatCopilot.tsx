"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Cpu,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  User,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { translations } from "@/lib/i18n/translations";
import { renderInlineMarkdown } from "@/components/portfolio/MarkdownArticle";

interface Citation {
  id: string;
  label: string;
  url: string;
  scope: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  modelUsed?: string;
  latencyMs?: number;
  refused?: boolean;
  refusalReason?: string;
}

interface ScopeOption {
  value: string;
  label: string;
}

interface ChatCopilotProps {
  projectScopes: ScopeOption[];
}

type ChatErrorState =
  | { type: "network" }
  | { type: "server"; status: number; message?: string }
  | null;

interface ChatApiSuccess {
  answer: string;
  citations?: Citation[];
  model_used?: string;
  latency_ms?: number;
  refused?: boolean;
  refusal_reason?: string;
}

interface ChatApiError {
  error?: string;
}

function isSafeExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function isSafeInternalUrl(url: string): boolean {
  return /^\/(?!\/)/.test(url);
}

function renderAssistantLines(content: string): React.ReactNode {
  return content.split(/\r?\n/).map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={`sp-${idx}`} className="h-1" />;

    const headingMatch = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (headingMatch) {
      return (
        <h4
          key={`h-${idx}`}
          className="pt-1 text-sm font-semibold text-[var(--accent)]"
        >
          {renderInlineMarkdown(headingMatch[2])}
        </h4>
      );
    }

    const bulletMatch = /^([-*•])\s+(.*)$/.exec(trimmed);
    if (bulletMatch) {
      return (
        <div key={`li-${idx}`} className="flex items-start gap-2 pl-1">
          <span
            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1">
            {renderInlineMarkdown(bulletMatch[2])}
          </span>
        </div>
      );
    }

    const numberedMatch = /^(\d+\.)\s+(.*)$/.exec(trimmed);
    if (numberedMatch) {
      return (
        <div key={`ol-${idx}`} className="flex items-start gap-2 pl-1">
          <span className="shrink-0 font-mono text-xs font-semibold leading-relaxed text-[var(--accent)] tabular-nums">
            {numberedMatch[1]}
          </span>
          <span className="min-w-0 flex-1">
            {renderInlineMarkdown(numberedMatch[2])}
          </span>
        </div>
      );
    }

    return <p key={`p-${idx}`}>{renderInlineMarkdown(trimmed)}</p>;
  });
}

export default function ChatCopilot({ projectScopes }: ChatCopilotProps) {
  const { lang } = useLanguage();
  const t = translations[lang].chat;

  const validScopeValues = useMemo(
    () => new Set(["all", "profile", ...projectScopes.map((p) => p.value)]),
    [projectScopes]
  );

  const searchParams = useSearchParams();
  const rawScope = searchParams.get("scope");
  const initialScope =
    rawScope && validScopeValues.has(rawScope) ? rawScope : "all";
  const initialQuery = (searchParams.get("q") || "").slice(0, 500);

  const [scope, setScope] = useState<string>(initialScope);
  const [input, setInput] = useState<string>(initialQuery);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<ChatErrorState>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const scopes: ScopeOption[] = [
    { value: "all", label: t.allScopeLabel },
    ...projectScopes,
    { value: "profile", label: t.profileScopeLabel },
  ];

  const sendMessage = async (textToSend: string, targetScope = scope) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const safeScope = validScopeValues.has(targetScope) ? targetScope : "all";

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorState(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, scope: safeScope }),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => null)) as
        | (ChatApiSuccess & ChatApiError)
        | null;

      if (!res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
        setErrorState({
          type: "server",
          status: res.status,
          message: typeof data?.error === "string" ? data.error : undefined,
        });
        return;
      }

      if (!data || typeof data.answer !== "string") {
        setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
        setErrorState({
          type: "server",
          status: res.status,
        });
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content: data.answer,
        citations: Array.isArray(data.citations) ? data.citations : [],
        modelUsed: data.model_used,
        latencyMs: data.latency_ms,
        refused: Boolean(data.refused),
        refusalReason: data.refusal_reason,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setInput("");
    } catch (err) {
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        controller.signal.aborted
      ) {
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      setErrorState({ type: "network" });
    } finally {
      if (abortControllerRef.current === controller) {
        setLoading(false);
        abortControllerRef.current = null;
      }
    }
  };

  useEffect(() => {
    setScope(initialScope);
    if (initialQuery) {
      // Auto-Fill Only: populate input and focus without auto-submitting
      setInput(initialQuery);
      inputRef.current?.focus();
    }
  }, [initialScope, initialQuery]);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input, scope);
  };

  const handleSelectChip = (chip: { scope: string; prompt: string }) => {
    // Auto-Fill Only: fill scope + input and focus without auto-submitting
    setScope(validScopeValues.has(chip.scope) ? chip.scope : "all");
    setInput(chip.prompt.slice(0, 500));
    inputRef.current?.focus();
  };

  const handleClearChat = () => {
    if (loading) return;
    setMessages([]);
    setInput("");
    setErrorState(null);
    inputRef.current?.focus();
  };

  const errorMessage =
    errorState?.type === "network"
      ? t.networkError
      : errorState?.type === "server"
        ? errorState.message || `${t.requestFailedPrefix} (${errorState.status})`
        : null;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-5xl flex-col px-4 py-6 sm:px-6 sm:py-8">
      {/* Studio Header Card */}
      <section className="bg-engineering-grid relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.badge}</span>
          </div>
          <span className="inline-flex items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--background)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--accent-emerald)]">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-emerald)]"
              aria-hidden="true"
            />
            <span>{t.guardrailsActive}</span>
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
          {t.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
          {t.subtitle}
        </p>
      </section>

      {/* Scope Switcher Toolbar */}
      <div className="mt-4 mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3">
        <span className="mr-1 font-mono text-[11px] font-medium text-[var(--muted)]">
          {t.scopeLabel}
        </span>
        {scopes.map((item) => {
          const active = scope === item.value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() => setScope(item.value)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                active
                  ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                  : "border border-[var(--border)] bg-[var(--background)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
              }`}
            >
              {item.label}
            </button>
          );
        })}

        {(messages.length > 0 || input.length > 0) && (
          <button
            type="button"
            onClick={handleClearChat}
            disabled={loading}
            className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{t.clearButton}</span>
          </button>
        )}
      </div>

      {/* Conversation Area */}
      <div className="min-w-0 flex-1 space-y-4 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--background)] text-[var(--accent)]">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold tracking-tight text-[var(--foreground)] sm:text-xl">
              {t.emptyTitle}
            </h2>
            <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-[var(--muted)]">
              {t.emptyDescPrefix}
              <code className="rounded border border-[var(--border)] bg-[var(--background)] px-1.5 py-0.5 font-mono text-xs text-[var(--accent)]">
                content/
              </code>
              {t.emptyDescSuffix}
            </p>
            <div className="mt-6 flex max-w-full flex-wrap justify-center gap-2">
              {t.starterChips.map((chip) => {
                const selected = input.trim() === chip.prompt.trim();
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleSelectChip(chip)}
                    className={`max-w-full cursor-pointer rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex min-w-0 gap-2.5 sm:gap-3 ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {msg.role === "assistant" && (
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--background)] text-[var(--accent)]">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                </div>
              )}

              <div
                className={`min-w-0 max-w-[88%] break-words rounded-xl px-4 py-3 text-sm leading-relaxed sm:max-w-[82%] ${
                  msg.role === "user"
                    ? "bg-[var(--accent)] font-medium text-[var(--accent-fg)]"
                    : "border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]"
                }`}
              >
                {msg.role === "assistant" ? (
                  <div className="space-y-1.5">
                    {renderAssistantLines(msg.content)}
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                )}

                {msg.role === "assistant" && (
                  <div className="mt-3 space-y-2.5 border-t border-[var(--border)] pt-2.5">
                    {(() => {
                      const safeCitations = (msg.citations ?? []).filter(
                        (cit) =>
                          isSafeExternalUrl(cit.url) ||
                          isSafeInternalUrl(cit.url)
                      );
                      if (safeCitations.length === 0) return null;
                      return (
                        <div className="flex flex-wrap gap-1.5">
                          {safeCitations.map((cit) => {
                            if (isSafeExternalUrl(cit.url)) {
                              return (
                                <a
                                  key={cit.id}
                                  href={cit.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex max-w-full items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--accent-emerald)] transition-colors hover:border-[var(--accent-emerald)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                                >
                                  <span className="truncate">{cit.label}</span>
                                  <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                                </a>
                              );
                            }
                            return (
                              <Link
                                key={cit.id}
                                href={cit.url}
                                className="inline-flex max-w-full items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--accent)] transition-colors hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                              >
                                <span className="truncate">{cit.label}</span>
                                <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                              </Link>
                            );
                          })}
                        </div>
                      );
                    })()}

                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                      {msg.refused ? (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[11px] font-medium text-amber-400 [.light_&]:text-amber-700 tabular-nums">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {t.guardrailActive} ({msg.refusalReason})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--accent-emerald)] tabular-nums">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.groundedSot}</span>
                        </span>
                      )}
                      {msg.modelUsed && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                          <Cpu className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{msg.modelUsed}</span>
                        </span>
                      )}
                      {typeof msg.latencyMs === "number" && (
                        <span className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                          {msg.latencyMs} ms
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {msg.role === "user" && (
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--muted)]">
                  <User className="h-4 w-4" aria-hidden="true" />
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div
            aria-live="polite"
            className="flex items-center gap-3 text-sm text-[var(--muted)]"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--background)] text-[var(--accent)]">
              <Bot className="h-4 w-4 animate-pulse" aria-hidden="true" />
            </div>
            <span>{t.loadingText}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {errorMessage && (
        <div
          role="alert"
          aria-live="polite"
          className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-400 [.light_&]:text-rose-700"
        >
          {errorMessage}
        </div>
      )}

      {/* Input Bar */}
      <form onSubmit={handleSubmit} className="mt-4 flex min-w-0 items-stretch gap-2">
        <label htmlFor="copilot-input" className="sr-only">
          {t.inputLabel}
        </label>
        <input
          id="copilot-input"
          ref={inputRef}
          type="text"
          autoComplete="off"
          readOnly={loading}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          placeholder={t.inputPlaceholder}
          className="min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus-visible:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        />
        <button
          type="submit"
          aria-label={t.sendButton}
          disabled={loading || !input.trim()}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">{t.sendButton}</span>
        </button>
      </form>
    </div>
  );
}
