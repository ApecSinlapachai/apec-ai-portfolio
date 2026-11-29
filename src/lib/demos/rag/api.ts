import type {
  DocumentListResponse,
  EvalSummaryResponse,
  HealthResponse,
  RAGQueryRequest,
  RAGQueryResponse,
  TriageTicketRequest,
  TriageTicketResponse,
} from "./types";

export const API_PROXY_PREFIX = (
  process.env.NEXT_PUBLIC_RAG_PROXY_PREFIX || "/api/proxy/rag"
).replace(/\/+$/, "");

export const HEALTH_TIMEOUT_MS = 18_000;
export const DEFAULT_TIMEOUT_MS = 45_000;

export class ApiError extends Error {
  status: number;
  retryAfterSeconds?: number;
  detail: string;

  constructor(message: string, status: number, retryAfterSeconds?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
    this.detail = message;
  }
}

/**
 * Normalize FastAPI error payloads (including 422 Pydantic validation arrays)
 * into a single human-readable string so JSX rendering never throws on objects.
 */
export function extractErrorDetail(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") {
    return typeof body === "string" && body.trim() ? body.trim() : fallback;
  }

  const detail = (body as { detail?: unknown }).detail;
  if (typeof detail === "string") {
    return detail.trim() || fallback;
  }

  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          const entry = item as { loc?: unknown; msg?: unknown };
          const msg = typeof entry.msg === "string" ? entry.msg.trim() : "";
          const loc = Array.isArray(entry.loc)
            ? entry.loc
                .filter((segment) => segment !== "body")
                .map((segment) => String(segment))
                .join(".")
            : "";
          if (msg) {
            return loc ? `${loc}: ${msg}` : msg;
          }
          try {
            return JSON.stringify(item);
          } catch {
            return "";
          }
        }
        return item != null ? String(item) : "";
      })
      .filter((part) => part.length > 0);

    if (parts.length > 0) {
      return parts.join("; ");
    }
    return fallback;
  }

  if (detail !== undefined && detail !== null) {
    try {
      const serialized = JSON.stringify(detail);
      if (serialized && serialized !== "{}" && serialized !== "[]") {
        return serialized;
      }
    } catch {
      // Ignore non-serializable error detail objects
    }
  }

  return fallback;
}

export function parseRetryAfterHeader(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function composeTimeoutSignal(
  timeoutMs: number,
  externalSignal?: AbortSignal,
): {
  signal: AbortSignal;
  didTimeout: () => boolean;
  cleanup: () => void;
} {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    if (!controller.signal.aborted) {
      timedOut = true;
      controller.abort(new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s`));
    }
  }, timeoutMs);

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    },
  };
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const headers: HeadersInit = {
    ...(init?.body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(init?.headers ?? {}),
  };

  const { signal, didTimeout, cleanup } = composeTimeoutSignal(
    timeoutMs,
    init?.signal ?? undefined,
  );

  try {
    const response = await fetch(`${API_PROXY_PREFIX}${path}`, {
      ...init,
      signal,
      headers,
      cache: "no-store",
    });

    if (!response.ok) {
      const retryAfter = parseRetryAfterHeader(response.headers.get("Retry-After"));
      const fallback = `Request failed (${response.status})`;
      let detail = fallback;
      try {
        const errBody: unknown = await response.json();
        detail = extractErrorDetail(errBody, fallback);
      } catch {
        // Keep default status message when body is non-JSON (e.g. 502/504 HTML).
      }
      throw new ApiError(detail, response.status, retryAfter);
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new ApiError(`Invalid JSON response (${response.status})`, response.status);
    }
  } catch (err) {
    if (didTimeout() && !(init?.signal?.aborted)) {
      throw new ApiError(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s`,
        504,
      );
    }
    throw err;
  } finally {
    cleanup();
  }
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/health", { method: "GET", signal }, HEALTH_TIMEOUT_MS);
}

export function queryRag(
  payload: RAGQueryRequest,
  signal?: AbortSignal,
): Promise<RAGQueryResponse> {
  return requestJson<RAGQueryResponse>("/api/v1/rag/query", {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

export function submitTriage(
  payload: TriageTicketRequest,
  signal?: AbortSignal,
): Promise<TriageTicketResponse> {
  return requestJson<TriageTicketResponse>("/api/v1/triage", {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

export function fetchDocuments(signal?: AbortSignal): Promise<DocumentListResponse> {
  return requestJson<DocumentListResponse>("/api/v1/documents", { method: "GET", signal });
}

export function fetchLatestEval(signal?: AbortSignal): Promise<EvalSummaryResponse> {
  return requestJson<EvalSummaryResponse>("/api/v1/eval/latest", { method: "GET", signal });
}
