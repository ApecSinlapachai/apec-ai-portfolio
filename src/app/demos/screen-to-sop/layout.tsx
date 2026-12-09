import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";

const TITLE = "Screen-to-SOP & Automation Generator — Live Demo | Apec Sinlapachai";
const DESCRIPTION =
  "Interactive Multimodal AI workbench turning screen recordings into structured SOP Markdown, native flowcharts, and verified Playwright Python or n8n JSON scripts with 0.00% hardcoded secret leaks.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/demos/screen-to-sop",
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/demos/screen-to-sop`,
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

export default function ScreenToSopDemoLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return children;
}
