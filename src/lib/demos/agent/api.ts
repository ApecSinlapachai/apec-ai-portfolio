import {
  composeTimeoutSignal,
  DEFAULT_TIMEOUT_MS,
  extractErrorDetail,
  HEALTH_TIMEOUT_MS,
  parseRetryAfterHeader,
} from "@/lib/demos/rag/api";
import type {
  ApprovalDecisionRequest,
  ApprovalDecisionResponse,
  ApprovalResponse,
  ApprovalStatus,
  AgentState,
  BenchmarkReport,
  DLQJobResponse,
  DLQReplayResponse,
  DLQStatus,
  HealthResponse,
  RunCreateRequest,
  RunDetailResponse,
  RunResponse,
} from "./types";

const RAW_PROXY_PREFIX = process.env.NEXT_PUBLIC_AGENT_PROXY_PREFIX ?? "/api/proxy/agent";
export const API_PROXY_PREFIX = RAW_PROXY_PREFIX.replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  retryAfterSeconds: number | null;
  detail: string;

  constructor(message: string, status: number, retryAfterSeconds: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
    this.detail = message;
  }
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<{ data: T; headers: Headers }> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && init?.body !== null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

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
      const retryAfter = parseRetryAfterHeader(response.headers.get("Retry-After")) ?? null;
      const fallback = `Request failed (${response.status})`;
      let detail = fallback;
      try {
        const errBody: unknown = await response.json();
        detail = extractErrorDetail(errBody, fallback);
      } catch {
        // Ignore non-JSON error payloads (e.g. 502/504 HTML)
      }
      throw new ApiError(detail, response.status, retryAfter);
    }

    try {
      const data = (await response.json()) as T;
      return { data, headers: response.headers };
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

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const { data } = await requestJson<HealthResponse>("/health", { signal }, HEALTH_TIMEOUT_MS);
  return data;
}

export async function createRun(
  payload: RunCreateRequest,
  idempotencyKey?: string,
  signal?: AbortSignal,
): Promise<{ data: RunDetailResponse; replayed: boolean }> {
  const headers: Record<string, string> = {};
  if (idempotencyKey && idempotencyKey.trim()) {
    headers["Idempotency-Key"] = idempotencyKey.trim();
  }
  const { data, headers: resHeaders } = await requestJson<RunDetailResponse>("/api/v1/runs", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal,
  });
  const replayed = resHeaders.get("X-Idempotency-Replayed")?.toLowerCase() === "true";
  return { data, replayed };
}

export async function listRuns(
  state?: AgentState,
  limit = 25,
  signal?: AbortSignal,
): Promise<RunResponse[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (state) {
    params.set("state", state);
  }
  const { data } = await requestJson<RunResponse[]>(`/api/v1/runs?${params.toString()}`, {
    signal,
  });
  return data;
}

export async function getRunDetail(
  runId: string,
  signal?: AbortSignal,
): Promise<RunDetailResponse> {
  const { data } = await requestJson<RunDetailResponse>(
    `/api/v1/runs/${encodeURIComponent(runId)}`,
    { signal },
  );
  return data;
}

export async function listApprovals(
  status?: ApprovalStatus,
  limit = 50,
  signal?: AbortSignal,
): Promise<ApprovalResponse[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (status) {
    params.set("status", status);
  }
  const { data } = await requestJson<ApprovalResponse[]>(
    `/api/v1/approvals?${params.toString()}`,
    { signal },
  );
  return data;
}

export async function decideApproval(
  approvalId: string,
  payload: ApprovalDecisionRequest,
  signal?: AbortSignal,
): Promise<ApprovalDecisionResponse> {
  const { data } = await requestJson<ApprovalDecisionResponse>(
    `/api/v1/approvals/${encodeURIComponent(approvalId)}/decision`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      signal,
    },
  );
  return data;
}

export async function listDlqJobs(
  status?: DLQStatus,
  limit = 50,
  signal?: AbortSignal,
): Promise<DLQJobResponse[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (status) {
    params.set("status", status);
  }
  const { data } = await requestJson<DLQJobResponse[]>(`/api/v1/dlq?${params.toString()}`, {
    signal,
  });
  return data;
}

export async function replayDlqJob(
  jobId: string,
  forceFailure = false,
  signal?: AbortSignal,
): Promise<DLQReplayResponse> {
  const params = new URLSearchParams();
  if (forceFailure) {
    params.set("force_failure", "true");
  }
  const qs = params.toString();
  const { data } = await requestJson<DLQReplayResponse>(
    `/api/v1/dlq/${encodeURIComponent(jobId)}/replay${qs ? `?${qs}` : ""}`,
    {
      method: "POST",
      signal,
    },
  );
  return data;
}

export async function fetchBenchmark(signal?: AbortSignal): Promise<BenchmarkReport> {
  const { data } = await requestJson<BenchmarkReport>("/api/v1/benchmark", { signal });
  return data;
}
