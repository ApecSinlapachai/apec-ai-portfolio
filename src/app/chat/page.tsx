import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getAllProjects } from "@/lib/content/loader";
import ChatCopilot from "@/components/chat/ChatCopilot";
import { SITE_URL } from "@/lib/site";

const TITLE = "AI Portfolio Copilot | Apec Sinlapachai";
const DESCRIPTION =
  "Ask grounded questions in English or Thai about Apec Sinlapachai's production AI projects, architectures, eval benchmarks, and hiring readiness.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/chat",
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/chat`,
    siteName: "Apec Sinlapachai — AI & AI Automation Engineer",
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export default function ChatPage() {
  const projects = getAllProjects();
  const projectScopes = projects.map((p) => ({
    value: p.slug,
    label: p.shortTitle,
  }));

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-[var(--muted)] sm:px-6">
          Loading AI Portfolio Copilot...
        </div>
      }
    >
      <ChatCopilot projectScopes={projectScopes} />
    </Suspense>
  );
}
