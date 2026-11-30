# ADR 0004 — Streaming Route Handler Proxy for `/api/proxy/sop/*` (SSE)

- **Status:** Accepted
- **Date:** 2026-11-30
- **Deciders:** Apec Sinlapachai

## Context

`apec-ai-portfolio` enforces a non-negotiable **Zero Cross-Origin Browser Calls** guardrail: browser code in `/demos/*` must never call `*.onrender.com` directly.

For Project #1 (`/api/proxy/rag/*`) and Project #2 (`/api/proxy/agent/*`), all endpoints return standard JSON responses and are proxied via `next.config.ts` `rewrites()`.

Project #3 (`screen-to-sop-automation`) streams live 4-stage pipeline progress (`extracting` -> `sanitizing` -> `composing_sop` -> `synthesizing_script` -> `complete`) over **Server-Sent Events (`POST /api/v1/analyze/stream`)**, and accepts up to 14 client-extracted JPEG keyframes (`<= 300 KB` each).

## Decision

Implement a dedicated Next.js App Router streaming Route Handler at `src/app/api/proxy/sop/[...path]/route.ts` with:
- `runtime = "nodejs"`, `dynamic = "force-dynamic"`, `maxDuration = 60`
- Strict method + exact path allowlist (`GET`: `health`, `api/v1/samples`, `api/v1/runs`; `POST`: `api/v1/analyze/stream`, `api/v1/verify`) to prevent SSRF and path traversal
- Server-side target resolution via `process.env.SOP_API_PROXY_TARGET` (default `https://screen-to-sop-api.onrender.com`, validated `^https?://`)
- Explicit `4 MB` request body ceiling (`413 Payload Too Large`) aligned with Vercel Hobby's hard `4.5 MB` Edge payload cap (client keyframe extractor budgets `<= 2.75 MB` raw / `<= ~3.7 MB` Base64 JSON; commented to restore to `6 MB` when migrating to Self-Host VPS + Coolify/Dokploy)
- Pass-through streaming of `upstream.body` with `Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no` for `text/event-stream` responses (omitting HTTP/1.1 hop-by-hop `Connection` header for HTTP/2 compatibility)
- Structured JSON `502` responses on upstream failure without leaking internal stack traces

## Consequences

- **Positive:** Live SSE chunks flush incrementally to the browser without proxy buffering, while keeping `SOP_API_PROXY_TARGET` server-side only and maintaining 0 direct `*.onrender.com` calls in browser network logs.
- **Trade-off:** Adds one small Route Handler file instead of a single `next.config.ts` rewrite rule, which is justified by SSE header control (`X-Accel-Buffering: no`) and explicit 6 MB body-size enforcement.
