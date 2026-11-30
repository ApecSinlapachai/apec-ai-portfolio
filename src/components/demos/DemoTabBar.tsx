"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

export interface DemoTabItem<T extends string = string> {
  id: T;
  label: string;
  icon: ReactNode;
  badge?: number;
  badgeTone?: "amber" | "rose" | "indigo" | "cyan" | "violet";
}

interface DemoTabBarProps<T extends string = string> {
  tabs: DemoTabItem<T>[];
  activeTab: T;
  onChange: (tabId: T) => void;
  accent: "indigo" | "cyan" | "violet";
  ariaLabel?: string;
  idPrefix?: string;
}

const ACCENT_CLASSES = {
  indigo: {
    active: "border-indigo-500 text-indigo-300",
    ring: "focus-visible:ring-indigo-400",
  },
  cyan: {
    active: "border-cyan-500 text-cyan-300",
    ring: "focus-visible:ring-cyan-400",
  },
  violet: {
    active: "border-violet-500 text-violet-300",
    ring: "focus-visible:ring-violet-400",
  },
} as const;

const BADGE_TONE_CLASSES = {
  amber: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  rose: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  indigo: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
  cyan: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
  violet: "border-violet-500/40 bg-violet-500/15 text-violet-300",
} as const;

export function DemoTabBar<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  accent,
  ariaLabel,
  idPrefix,
}: DemoTabBarProps<T>) {
  const accentStyle = ACCENT_CLASSES[accent];
  const fallbackId = useId();
  const prefix = idPrefix ?? fallbackId;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (tabs.length === 0) return;

    let nextIndex: number | null = null;
    switch (event.key) {
      case "ArrowRight":
        nextIndex = (index + 1) % tabs.length;
        break;
      case "ArrowLeft":
        nextIndex = (index - 1 + tabs.length) % tabs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    onChange(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex gap-1 overflow-x-auto border-b border-[var(--border)]"
    >
      {tabs.map((tab, index) => {
        const active = tab.id === activeTab;
        const badgeClass = BADGE_TONE_CLASSES[tab.badgeTone ?? accent];

        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`${prefix}-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`${prefix}-panel-${tab.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${accentStyle.ring} sm:text-sm ${
              active
                ? accentStyle.active
                : "border-transparent text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {typeof tab.badge === "number" && tab.badge > 0 && (
              <span
                className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums ${badgeClass}`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
