import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError as RagApiError,
  DEFAULT_TIMEOUT_MS,
  HEALTH_TIMEOUT_MS,
  extractErrorDetail,
  fetchHealth as fetchRagHealth,
  queryRag,
  submitTriage,
} from "@/lib/demos/rag/api";
import {
  ApiError as AgentApiError,
  createRun,
  decideApproval,
  fetchHealth as fetchAgentHealth,
  getRunDetail,
  replayDlqJob,
} from "@/lib/demos/agent/api";
import {
  API_PROXY_PREFIX as SOP_PROXY_PREFIX,
  extractErrorDetail as extractSopErrorDetail,
  parseSseBlock,
  streamAnalyzeWorkflow,
} from "@/lib/demos/sop/api";

function makeJsonResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {},
): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

function makeHtmlResponse(html: string, status: number): Response {
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html" },
  });
}

describe("Demo API Clients Resilience & Error Normalization", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    globalThis.fetch = originalFetch;
  });

  it("extractErrorDetail handles strings, FastAPI 422 arrays, and fallbacks", () => {
    expect(extractErrorDetail({ detail: "Ticket not found" }, "Fallback")).toBe(
      "Ticket not found",
    );

    expect(
      extractErrorDetail(
        {
          detail: [
            {
              type: "string_too_short",
              loc: ["body", "message"],
              msg: "String should have at least 5 characters",
            },
            {
              type: "missing",
              loc: ["body", "source_channel"],
              msg: "Field required",
            },
          ],
        },
        "Request failed (422)",
      ),
    ).toBe(
      "message: String should have at least 5 characters; source_channel: Field required",
    );

    expect(extractErrorDetail({ detail: [] }, "Request failed (422)")).toBe(
      "Request failed (422)",
    );
    expect(extractErrorDetail(null, "Request failed (500)")).toBe(
      "Request failed (500)",
    );
  });

  it("formats FastAPI 422 validation arrays into string ApiError.detail for RAG and Agent clients", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        makeJsonResponse(
          {
            detail: [
              {
                loc: ["body", "message"],
                msg: "String should have at least 5 characters",
              },
            ],
          },
          { status: 422 },
        ),
      )
      .mockResolvedValueOnce(
        makeJsonResponse(
          {
            detail: [
              {
                loc: ["body", "customer_ref"],
                msg: "String should have at most 128 characters",
              },
            ],
          },
          { status: 422 },
        ),
      );
    globalThis.fetch = fetchMock;

    let ragErr: unknown;
    try {
      await submitTriage({ message: "hi", source_channel: "web_demo" });
    } catch (err) {
      ragErr = err;
    }
    expect(ragErr).toBeInstanceOf(RagApiError);
    expect((ragErr as RagApiError).status).toBe(422);
    expect(typeof (ragErr as RagApiError).detail).toBe("string");
    expect((ragErr as RagApiError).detail).toBe(
      "message: String should have at least 5 characters",
    );

    let agentErr: unknown;
    try {
      await createRun({
        message: "test",
        customer_ref: "x".repeat(200),
        workflow_type: "customer_ops",
        source: "demo",
      });
    } catch (err) {
      agentErr = err;
    }
    expect(agentErr).toBeInstanceOf(AgentApiError);
    expect((agentErr as AgentApiError).status).toBe(422);
    expect(typeof (agentErr as AgentApiError).detail).toBe("string");
    expect((agentErr as AgentApiError).detail).toBe(
      "customer_ref: String should have at most 128 characters",
    );
  });

  it("handles 502/504 HTML gateway error pages cleanly without crashing JSON.parse", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(makeHtmlResponse("<html><body>502 Bad Gateway</body></html>", 502))
      .mockResolvedValueOnce(makeHtmlResponse("<html><body>504 Gateway Timeout</body></html>", 504));
    globalThis.fetch = fetchMock;

    await expect(queryRag({ query: "SLA?", language_hint: "en" })).rejects.toMatchObject({
      name: "ApiError",
      status: 502,
      detail: "Request failed (502)",
    });

    await expect(fetchAgentHealth()).rejects.toMatchObject({
      name: "ApiError",
      status: 504,
      detail: "Request failed (504)",
    });
  });

  it("throws ApiError when a 200 OK response contains non-JSON body", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(makeHtmlResponse("<html>Unexpected Proxy HTML</html>", 200))
      .mockResolvedValueOnce(makeHtmlResponse("<html>Unexpected Proxy HTML</html>", 200));
    globalThis.fetch = fetchMock;

    await expect(fetchRagHealth()).rejects.toMatchObject({
      name: "ApiError",
      status: 200,
      detail: "Invalid JSON response (200)",
    });

    await expect(fetchAgentHealth()).rejects.toMatchObject({
      name: "ApiError",
      status: 200,
      detail: "Invalid JSON response (200)",
    });
  });

  it("parses Retry-After headers on HTTP 429 responses", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        makeJsonResponse(
          { detail: "Rate limit exceeded" },
          { status: 429, headers: { "Retry-After": "45" } },
        ),
      )
      .mockResolvedValueOnce(
        makeJsonResponse(
          { detail: "Too many requests" },
          { status: 429, headers: { "Retry-After": "invalid-value" } },
        ),
      );
    globalThis.fetch = fetchMock;

    await expect(queryRag({ query: "refund?", language_hint: "auto" })).rejects.toMatchObject({
      status: 429,
      retryAfterSeconds: 45,
      detail: "Rate limit exceeded",
    });

    await expect(
      decideApproval("app-1", {
        decision: "APPROVED",
        decided_by: "reviewer",
        decision_reason: "ok",
      }),
    ).rejects.toMatchObject({
      status: 429,
      retryAfterSeconds: null,
      detail: "Too many requests",
    });
  });

  it("parses X-Idempotency-Replayed header and URI-encodes path parameters", async () => {
    const mockRunDetail = {
      id: "run/with space",
      idempotency_key: "key-1",
      current_state: "COMPLETED",
      routing_tier: "FAST",
      detected_intent: "general_inquiry",
      confidence: 0.95,
      redaction_summary: { total_redacted: 0, entity_counts: {} },
      redacted_input: { message: "hello" },
      draft_response: "ok",
      proposed_action: null,
      execution_result: null,
      attempt_count: 1,
      total_input_tokens: 10,
      total_output_tokens: 5,
      total_cost_usd: 0.0001,
      total_latency_ms: 120,
      transitions: [],
    };

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        makeJsonResponse(mockRunDetail, {
          status: 200,
          headers: { "X-Idempotency-Replayed": "TRUE" },
        }),
      )
      .mockResolvedValueOnce(makeJsonResponse(mockRunDetail, { status: 200 }))
      .mockResolvedValueOnce(makeJsonResponse({ status: "ok" }, { status: 200 }));
    globalThis.fetch = fetchMock;

    const replayedRes = await createRun(
      {
        message: "Check status",
        customer_ref: null,
        workflow_type: "customer_ops",
        source: "demo",
      },
      "key-1",
    );
    expect(replayedRes.replayed).toBe(true);

    await getRunDetail("run/123?foo=bar");
    expect(fetchMock.mock.calls[1][0]).toBe("/api/proxy/agent/api/v1/runs/run%2F123%3Ffoo%3Dbar");

    await replayDlqJob("job/abc", true);
    expect(fetchMock.mock.calls[2][0]).toBe(
      "/api/proxy/agent/api/v1/dlq/job%2Fabc/replay?force_failure=true",
    );
  });

  it("aborts timed-out requests with ApiError 504 and honors caller AbortSignal", async () => {
    vi.useFakeTimers();

    const fetchMock = vi.fn<typeof fetch>((_input, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(init.signal?.reason ?? new DOMException("Aborted", "AbortError"));
        });
      });
    });
    globalThis.fetch = fetchMock;

    const healthPromise = fetchRagHealth();
    const expectation = expect(healthPromise).rejects.toMatchObject({
      name: "ApiError",
      status: 504,
      detail: `Request timed out after ${Math.round(HEALTH_TIMEOUT_MS / 1000)}s`,
    });

    await vi.advanceTimersByTimeAsync(HEALTH_TIMEOUT_MS + 10);
    await expectation;

    const externalController = new AbortController();
    const queryPromise = queryRag(
      { query: "SLA?", language_hint: "en" },
      externalController.signal,
    );
    const abortExpectation = expect(queryPromise).rejects.toThrow("User cancelled");
    externalController.abort(new Error("User cancelled"));
    await vi.advanceTimersByTimeAsync(1);
    await abortExpectation;

    expect(DEFAULT_TIMEOUT_MS).toBeGreaterThan(HEALTH_TIMEOUT_MS);
  });

  it("enforces same-origin /api/proxy/sop prefix, formats FastAPI 422 errors, and parses SSE progress/complete/error events", async () => {
    expect(SOP_PROXY_PREFIX).toBe("/api/proxy/sop");
    expect(SOP_PROXY_PREFIX).not.toContain("onrender.com");

    expect(
      extractSopErrorDetail(
        {
          detail: [
            { loc: ["body", "keyframes"], msg: "List should have at least 1 item" },
          ],
        },
        "Fallback",
      ),
    ).toBe("body.keyframes: List should have at least 1 item");

    const progressEvent = parseSseBlock(
      'event: progress\ndata: {"stage":"sanitizing","message":"Redacting PII"}',
    );
    expect(progressEvent).toMatchObject({
      event: "progress",
      stage: "sanitizing",
      message: "Redacting PII",
    });

    // Non-JSON keepalive / heartbeat lines should be safely ignored
    expect(parseSseBlock("data: :keepalive")).toBeNull();
    expect(parseSseBlock("event: progress\ndata: not-json")).toBeNull();

    const completeArtifactPayload = {
      model_used: "gemini-2.5-flash-lite",
      used_fallback: false,
      fallback_reason: null,
      workflow: {
        workflow_title: "Demo Workflow",
        goal_summary: "Synthetic test",
        detected_apps: ["Web"],
        recommended_automation_mode: "playwright_python",
        automation_rationale: "UI workflow",
        steps: [],
      },
      sanitization: {
        findings: [],
        env_example: "",
        secrets_redacted_count: 0,
      },
      sop: {
        title: "Demo SOP",
        markdown: "# Demo SOP",
        mermaid_flowchart: "flowchart TD\n  A[Start] --> B[End]",
      },
      script: {
        automation_mode: "playwright_python",
        filename: "workflow.py",
        language: "python",
        script_content: "print('ok')",
        required_env_vars: [],
        repair_attempts: 0,
        verification: {
          syntax_valid: true,
          schema_valid: true,
          hardcoded_secret_count: 0,
          forbidden_ops_detected: [],
          warnings: [],
          overall_passed: true,
        },
      },
    };

    const ssePayload = [
      'event: progress\ndata: {"stage":"extracting","message":"Extracting steps"}\n\n',
      "data: :heartbeat\n\n",
      `event: complete\ndata: ${JSON.stringify({
        stage: "complete",
        message: "Done",
        payload: completeArtifactPayload,
      })}\n\n`,
    ].join("");

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(ssePayload));
        controller.close();
      },
    });

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(stream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
    globalThis.fetch = fetchMock;

    const stages: string[] = [];
    let completedModel = "";
    const artifact = await streamAnalyzeWorkflow(
      { sample_id: "sample-1" },
      {
        onProgress: (ev) => stages.push(ev.stage),
        onComplete: (res) => {
          completedModel = res.model_used;
        },
      },
    );

    expect(fetchMock.mock.calls[0][0]).toBe("/api/proxy/sop/api/v1/analyze/stream");
    expect(stages).toEqual(["extracting", "complete"]);
    expect(completedModel).toBe("gemini-2.5-flash-lite");
    expect(artifact.model_used).toBe("gemini-2.5-flash-lite");

    const malformedStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            'event: complete\ndata: {"stage":"complete","message":"Done","payload":{"model_used":"gemini-2.5-flash-lite"}}\n\n',
          ),
        );
        controller.close();
      },
    });
    fetchMock.mockResolvedValueOnce(
      new Response(malformedStream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    );

    await expect(
      streamAnalyzeWorkflow(
        { sample_id: "sample-1" },
        { onProgress: () => {}, onComplete: () => {} },
      ),
    ).rejects.toThrow("incomplete SOP artifact payload");

    const errorStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode('event: error\ndata: {"detail":"Upstream quota exceeded"}\n\n'),
        );
        controller.close();
      },
    });
    fetchMock.mockResolvedValueOnce(
      new Response(errorStream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    );

    await expect(
      streamAnalyzeWorkflow(
        { sample_id: "sample-1" },
        { onProgress: () => {}, onComplete: () => {} },
      ),
    ).rejects.toThrow("Upstream quota exceeded");
  });
});
