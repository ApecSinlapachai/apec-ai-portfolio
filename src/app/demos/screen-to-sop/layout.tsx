import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Screen-to-SOP & Automation Generator — Live Demo | Apec Sinlapachai",
  description:
    "Interactive Multimodal AI workbench turning screen recordings into SOP Markdown, native flowcharts, and verified Playwright Python or n8n JSON scripts with 0.00% hardcoded secret leaks.",
  openGraph: {
    title: "Screen-to-SOP & Automation Generator — Live Demo",
    description:
      "Client-side keyframe extraction, real-time SSE streaming, Secret/PDPA-to-.env sanitizer, and AST/schema script verification.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Screen-to-SOP & Automation Generator — Live Demo",
    description:
      "Turn screen workflows into SOPs and verified Playwright/n8n scripts with zero hardcoded secrets.",
  },
};

export default function ScreenToSopDemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
