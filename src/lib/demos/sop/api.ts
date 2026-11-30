import type {
  AnalyzeWorkflowRequest,
  AnalyzeWorkflowResponse,
  HealthResponse,
  SampleWorkflowSummary,
  SseProgressEvent,
} from "./types";

export const API_PROXY_PREFIX = "/api/proxy/sop";

const DEFAULT_TIMEOUT_MS = 15_000;
const STREAM_TIMEOUT_MS = 60_000;

export function extractErrorDetail(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const detail = (body as { detail?: unknown }).detail;
  if (typeof detail === "string" && detail.trim()) {
    return detail.trim();
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          const loc = Array.isArray((item as { loc?: unknown }).loc)
            ? (item as { loc: unknown[] }).loc.join(".")
            : "";
          const msg =
            typeof (item as { msg?: unknown }).msg === "string"
              ? (item as { msg: string }).msg
              : "";
          if (loc && msg) return `${loc}: ${msg}`;
          if (msg) return msg;
        }
        return "";
      })
      .filter(Boolean);
    if (messages.length > 0) {
      return messages.join("; ");
    }
  }
  return fallback;
}

function createTimedSignal(
  timeoutMs: number,
  externalSignal?: AbortSignal
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Request timed out after ${timeoutMs}ms`));
  }, timeoutMs);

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

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    },
  };
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const { signal: timedSignal, cleanup } = createTimedSignal(
    DEFAULT_TIMEOUT_MS,
    signal
  );
  try {
    const response = await fetch(`${API_PROXY_PREFIX}/health`, {
      cache: "no-store",
      signal: timedSignal,
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(
        extractErrorDetail(body, `Health check failed (${response.status})`)
      );
    }
    return (await response.json()) as HealthResponse;
  } finally {
    cleanup();
  }
}

export async function fetchSamples(
  signal?: AbortSignal
): Promise<SampleWorkflowSummary[]> {
  const { signal: timedSignal, cleanup } = createTimedSignal(
    DEFAULT_TIMEOUT_MS,
    signal
  );
  try {
    const response = await fetch(`${API_PROXY_PREFIX}/api/v1/samples`, {
      cache: "no-store",
      signal: timedSignal,
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(
        extractErrorDetail(
          body,
          `Could not load sample workflows (${response.status})`
        )
      );
    }
    return (await response.json()) as SampleWorkflowSummary[];
  } finally {
    cleanup();
  }
}

export interface StreamAnalyzeCallbacks {
  onProgress: (event: SseProgressEvent) => void;
  onComplete: (result: AnalyzeWorkflowResponse) => void;
}

function isCompleteWorkflowPayload(
  payload: unknown
): payload is AnalyzeWorkflowResponse {
  if (!payload || typeof payload !== "object") return false;
  const candidate = payload as Record<string, unknown>;
  const workflow = candidate.workflow;
  const sanitization = candidate.sanitization;
  const sop = candidate.sop;
  const script = candidate.script;
  if (
    !workflow ||
    typeof workflow !== "object" ||
    !sanitization ||
    typeof sanitization !== "object" ||
    !sop ||
    typeof sop !== "object" ||
    !script ||
    typeof script !== "object"
  ) {
    return false;
  }
  const verification = (script as Record<string, unknown>).verification;
  return Boolean(verification && typeof verification === "object");
}

export function parseSseBlock(block: string): SseProgressEvent | null {
  const lines = block.split(/\r?\n/);
  let eventName: "progress" | "complete" | "error" = "progress";
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith("event:")) {
      const value = line.slice(6).trim();
      if (value === "complete" || value === "progress" || value === "error") {
        eventName = value;
      }
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }

  if (dataLines.length === 0) {
    return null;
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(dataLines.join("\n"));
  } catch {
    // Ignore non-JSON keepalive or heartbeat data frames
    return null;
  }

  if (!parsedRaw || typeof parsedRaw !== "object") {
    return null;
  }

  const parsed = parsedRaw as {
    stage?: SseProgressEvent["stage"];
    message?: string;
    detail?: string;
    payload?: Record<string, unknown>;
  };

  return {
    event: eventName,
    stage: parsed.stage ?? "extracting",
    message: parsed.message ?? parsed.detail ?? "",
    payload:
      parsed.payload && typeof parsed.payload === "object"
        ? parsed.payload
        : {},
  };
}

export async function streamAnalyzeWorkflow(
  request: AnalyzeWorkflowRequest,
  callbacks: StreamAnalyzeCallbacks,
  signal?: AbortSignal
): Promise<AnalyzeWorkflowResponse> {
  const { signal: timedSignal, cleanup } = createTimedSignal(
    STREAM_TIMEOUT_MS,
    signal
  );
  try {
    const response = await fetch(`${API_PROXY_PREFIX}/api/v1/analyze/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify(request),
      signal: timedSignal,
    });

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(
        extractErrorDetail(body, `Analysis request failed (${response.status})`)
      );
    }

    if (!response.body) {
      throw new Error("Streaming response body was empty.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalResult: AnalyzeWorkflowResponse | null = null;

    const handleParsedEvent = (parsed: SseProgressEvent) => {
      if (parsed.event === "error") {
        throw new Error(
          parsed.message || "Pipeline stream reported an upstream error."
        );
      }
      callbacks.onProgress(parsed);
      if (parsed.event === "complete" || parsed.stage === "complete") {
        if (isCompleteWorkflowPayload(parsed.payload)) {
          finalResult = parsed.payload;
          callbacks.onComplete(finalResult);
        } else if (parsed.event === "complete") {
          throw new Error(
            "Stream returned an incomplete SOP artifact payload."
          );
        }
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split(/\r?\n\r?\n/);
        buffer = chunks.pop() ?? "";

        for (const chunk of chunks) {
          const trimmed = chunk.trim();
          if (!trimmed) continue;
          const parsed = parseSseBlock(trimmed);
          if (!parsed) continue;
          handleParsedEvent(parsed);
        }
      }

      if (buffer.trim()) {
        const parsed = parseSseBlock(buffer.trim());
        if (parsed) {
          handleParsedEvent(parsed);
        }
      }
    } finally {
      try {
        await reader.cancel();
      } catch {
        // Ignore cancellation errors on already-closed streams
      }
      reader.releaseLock();
    }

    if (!finalResult) {
      throw new Error(
        "Stream ended before returning the completed SOP artifact."
      );
    }

    return finalResult;
  } finally {
    cleanup();
  }
}
