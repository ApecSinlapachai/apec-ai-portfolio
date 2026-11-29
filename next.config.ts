import type { NextConfig } from "next";

const normalizeTarget = (value: string | undefined, fallback: string): string => {
  const candidate = value?.trim();
  if (!candidate) return fallback.replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(candidate)) {
    throw new Error(
      `Invalid proxy target URL "${candidate}": must start with http:// or https://`
    );
  }
  return candidate.replace(/\/+$/, "");
};

const RAG_PUBLIC_ROUTES = [
  "/health",
  "/api/v1/rag/query",
  "/api/v1/triage",
  "/api/v1/documents",
  "/api/v1/eval/latest",
] as const;

const AGENT_PUBLIC_ROUTES = [
  "/health",
  "/api/v1/runs",
  "/api/v1/runs/:id",
  "/api/v1/approvals",
  "/api/v1/approvals/:id/decision",
  "/api/v1/dlq",
  "/api/v1/dlq/:id/replay",
  "/api/v1/benchmark",
] as const;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const ragTarget = normalizeTarget(
      process.env.RAG_API_PROXY_TARGET,
      "https://enterprise-rag-ops-copilot-api.onrender.com"
    );
    const agentTarget = normalizeTarget(
      process.env.AGENT_API_PROXY_TARGET,
      "https://production-ai-agent-ops-api.onrender.com"
    );

    return [
      ...RAG_PUBLIC_ROUTES.map((route) => ({
        source: `/api/proxy/rag${route}`,
        destination: `${ragTarget}${route}`,
      })),
      ...AGENT_PUBLIC_ROUTES.map((route) => ({
        source: `/api/proxy/agent${route}`,
        destination: `${agentTarget}${route}`,
      })),
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
