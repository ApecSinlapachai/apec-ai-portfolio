import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const DEFAULT_SOP_API_TARGET = "https://screen-to-sop-api.onrender.com";
// Vercel Hobby enforces a hard 4.5 MB Edge Gateway payload limit across all routes.
// Full-Spec / Self-Host (Neon Launch + VPS / Coolify / Dokploy):
//   restore to `const MAX_REQUEST_BODY_BYTES = 6 * 1024 * 1024;` (6 MB ceiling for <= 14 x 300 KB keyframes)
const MAX_REQUEST_BODY_BYTES = 4 * 1024 * 1024; // 4 MB Vercel Hobby-safe ceiling
const MAX_REQUEST_BODY_MB = Math.round(MAX_REQUEST_BODY_BYTES / (1024 * 1024));

const ALLOWED_ROUTES: Record<"GET" | "POST", ReadonlySet<string>> = {
  GET: new Set(["health", "api/v1/samples", "api/v1/runs"]),
  POST: new Set(["api/v1/analyze/stream", "api/v1/verify"]),
};

function getSopApiBaseUrl(): string {
  const raw = process.env.SOP_API_PROXY_TARGET?.trim();
  if (raw && /^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, "");
  }
  return DEFAULT_SOP_API_TARGET;
}

function isAllowedRoute(method: "GET" | "POST", joinedPath: string): boolean {
  if (!joinedPath || joinedPath.includes("..") || joinedPath.includes("\\")) {
    return false;
  }
  return ALLOWED_ROUTES[method].has(joinedPath);
}

async function proxyRequest(
  request: NextRequest,
  method: "GET" | "POST",
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  const { path } = await context.params;
  const joinedPath = path.join("/");

  if (!isAllowedRoute(method, joinedPath)) {
    return NextResponse.json(
      { detail: "Unsupported Screen-to-SOP proxy route." },
      { status: 404 }
    );
  }

  let body: string | undefined;
  if (method === "POST") {
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_REQUEST_BODY_BYTES) {
        return NextResponse.json(
          { detail: `Request payload exceeds the ${MAX_REQUEST_BODY_MB} MB safety limit.` },
          { status: 413 }
        );
      }
    }

    body = await request.text();
    if (Buffer.byteLength(body, "utf8") > MAX_REQUEST_BODY_BYTES) {
      return NextResponse.json(
        { detail: `Request payload exceeds the ${MAX_REQUEST_BODY_MB} MB safety limit.` },
        { status: 413 }
      );
    }
  }

  const upstreamUrl = new URL(`${getSopApiBaseUrl()}/${joinedPath}`);
  upstreamUrl.search = request.nextUrl.search;

  const forwardHeaders = new Headers();
  const contentType = request.headers.get("content-type");
  const accept = request.headers.get("accept");
  if (contentType) forwardHeaders.set("content-type", contentType);
  if (accept) forwardHeaders.set("accept", accept);

  try {
    const upstream = await fetch(upstreamUrl.toString(), {
      method,
      headers: forwardHeaders,
      body,
      cache: "no-store",
      signal: request.signal,
    });

    const responseHeaders = new Headers();
    const upstreamContentType =
      upstream.headers.get("content-type") || "application/json";
    responseHeaders.set("content-type", upstreamContentType);

    if (upstreamContentType.includes("text/event-stream")) {
      responseHeaders.set("cache-control", "no-cache, no-transform");
      responseHeaders.set("x-accel-buffering", "no");
    } else {
      responseHeaders.set("cache-control", "no-store");
    }

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      {
        detail:
          "Screen-to-SOP upstream API is temporarily unreachable or waking from Render cold start.",
      },
      { status: 502 }
    );
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return proxyRequest(request, "GET", context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return proxyRequest(request, "POST", context);
}
