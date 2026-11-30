import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/proxy/sop/[...path]/route";

function makeContext(segments: string[]) {
  return { params: Promise.resolve({ path: segments }) };
}

describe("/api/proxy/sop/[...path] SSE Route Handler Proxy", () => {
  const originalFetch = globalThis.fetch;
  const originalTarget = process.env.SOP_API_PROXY_TARGET;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.SOP_API_PROXY_TARGET = "https://sop-backend.example.test";
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalTarget === undefined) {
      delete process.env.SOP_API_PROXY_TARGET;
    } else {
      process.env.SOP_API_PROXY_TARGET = originalTarget;
    }
  });

  it("rejects unknown paths, wrong methods, and path traversal attempts with 404 without calling upstream", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    globalThis.fetch = fetchMock;

    const cases: Array<{
      method: "GET" | "POST";
      segments: string[];
    }> = [
      { method: "GET", segments: ["admin", "secrets"] },
      { method: "GET", segments: ["..", "health"] },
      { method: "GET", segments: ["api\\v1\\samples"] },
      { method: "GET", segments: ["api", "v1", "analyze", "stream"] },
      { method: "POST", segments: ["health"] },
      { method: "POST", segments: ["api", "v1", "samples"] },
    ];

    for (const c of cases) {
      const req = new NextRequest(
        `http://localhost:3000/api/proxy/sop/${c.segments.join("/")}`,
        { method: c.method },
      );
      const res =
        c.method === "GET"
          ? await GET(req, makeContext(c.segments))
          : await POST(req, makeContext(c.segments));
      expect(res.status).toBe(404);
    }

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("proxies allowlisted GET routes to SOP_API_PROXY_TARGET with query string and no-store cache", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(JSON.stringify({ status: "ok", auth_mode: "demo_sandbox" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    globalThis.fetch = fetchMock;

    const req = new NextRequest(
      "http://localhost:3000/api/proxy/sop/api/v1/runs?limit=5",
      { method: "GET" },
    );
    const res = await GET(req, makeContext(["api", "v1", "runs"]));

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://sop-backend.example.test/api/v1/runs?limit=5",
    );
  });

  it("enforces the 4 MB body size cap on POST requests (both Content-Length header and actual body)", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    globalThis.fetch = fetchMock;

    const headerOverLimitReq = new NextRequest(
      "http://localhost:3000/api/proxy/sop/api/v1/analyze/stream",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": String(5 * 1024 * 1024),
        },
        body: JSON.stringify({ sample_id: "small" }),
      },
    );
    const res1 = await POST(
      headerOverLimitReq,
      makeContext(["api", "v1", "analyze", "stream"]),
    );
    expect(res1.status).toBe(413);
    const json1 = (await res1.json()) as { detail: string };
    expect(json1.detail).toContain("4 MB");

    const hugeBodyReq = new NextRequest(
      "http://localhost:3000/api/proxy/sop/api/v1/analyze/stream",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "x".repeat(4 * 1024 * 1024 + 64),
      },
    );
    const res2 = await POST(
      hugeBodyReq,
      makeContext(["api", "v1", "analyze", "stream"]),
    );
    expect(res2.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("streams text/event-stream responses with X-Accel-Buffering: no and without hop-by-hop Connection header", async () => {
    const encoder = new TextEncoder();
    const sseStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode('event: progress\ndata: {"stage":"extracting"}\n\n'),
        );
        controller.close();
      },
    });

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(sseStream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream; charset=utf-8" },
      }),
    );
    globalThis.fetch = fetchMock;

    const req = new NextRequest(
      "http://localhost:3000/api/proxy/sop/api/v1/analyze/stream",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ sample_id: "sample-1" }),
      },
    );

    const res = await POST(
      req,
      makeContext(["api", "v1", "analyze", "stream"]),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    expect(res.headers.get("cache-control")).toBe("no-cache, no-transform");
    expect(res.headers.get("x-accel-buffering")).toBe("no");
    expect(res.headers.get("connection")).toBeNull();
    expect(await res.text()).toContain("extracting");
  });

  it("masks upstream fetch errors as structured 502 JSON", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error("ECONNREFUSED 10.0.0.1:8000"));
    globalThis.fetch = fetchMock;

    const req = new NextRequest(
      "http://localhost:3000/api/proxy/sop/health",
      { method: "GET" },
    );
    const res = await GET(req, makeContext(["health"]));

    expect(res.status).toBe(502);
    const body = (await res.json()) as { detail: string };
    expect(body.detail).toContain("temporarily unreachable");
    expect(body.detail).not.toContain("ECONNREFUSED");
    expect(body.detail).not.toContain("10.0.0.1");
  });
});
