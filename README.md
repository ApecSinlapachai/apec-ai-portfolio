# Apec Sinlapachai — Unified AI & AI Automation Engineer Portfolio Hub

![Vitest](https://img.shields.io/badge/Vitest-43%2F43_Passing-22c55e?style=flat-square)
![Routes](https://img.shields.io/badge/Next.js_15-17%2F17_Routes-000000?style=flat-square&logo=nextdotjs)
![Flagships](https://img.shields.io/badge/Live_Flagships-3_Integrated-6366f1?style=flat-square)
![Cost](https://img.shields.io/badge/Cloud_Stack-%240%2Fmo_Vercel_Hobby-0ea5e9?style=flat-square&logo=vercel)

> **One unified Next.js 15 web hub** showcasing all **3 production AI engineering flagships** with live interactive demos: **Enterprise RAG Ops Copilot** (`/demos/rag-copilot`), **Production AI Agent Ops** (`/demos/agent-ops`), and **Screen-to-SOP & Automation Generator** (`/demos/screen-to-sop`), plus bilingual (`EN/TH`) Markdown case studies (`/projects/[slug]`) and a **Zero-Cold-Start AI Portfolio Copilot** (`/chat`).

🔗 **Live Portfolio Hub:** [https://apec-ai-portfolio.vercel.app/](https://apec-ai-portfolio.vercel.app/) · 💬 **Ask AI Copilot:** [https://apec-ai-portfolio.vercel.app/chat](https://apec-ai-portfolio.vercel.app/chat)

## Live Flagship Demos
- **Flagship #1 — Enterprise RAG Ops Copilot:** [`/demos/rag-copilot`](https://apec-ai-portfolio.vercel.app/demos/rag-copilot) *(Thai–English Hybrid RAG with `pgvector` + `PyThaiNLP` + `pg_trgm`, 3-Stage `$0` Guardrails & Pydantic v2 Triage)*
- **Flagship #2 — Production AI Agent Ops:** [`/demos/agent-ops`](https://apec-ai-portfolio.vercel.app/demos/agent-ops) *(LangGraph + PG16 `FOR UPDATE` HITL/DLQ Control Plane, Pre-LLM PDPA Redaction & Tiered Gemini Routing)*
- **Flagship #3 — Screen-to-SOP & Automation Generator:** [`/demos/screen-to-sop`](https://apec-ai-portfolio.vercel.app/demos/screen-to-sop) *(Multimodal Video/Keyframe Extraction, Hardened Same-Origin SSE Streaming, Secret-to-`.env` Sanitizer & AST-Verified Playwright/n8n Scripts)*

## Architecture

```mermaid
flowchart LR
    Content["content/*.md (Markdown + Zod SOT)"] --> Showcase["/ & /projects/[slug] (EN/TH SSG + next/og)"]
    Content --> ChatAPI["/api/chat (Vercel Serverless)"]
    ChatUI["/chat (TH/EN/Mixed)"] --> ChatAPI
    ChatAPI --> Gemini["Gemini 3.x (@google/genai) + Fallback"]
    Demo1["/demos/rag-copilot"] -->|"/api/proxy/rag/*"| Render1["Flagship #1: FastAPI + PG16 pgvector"]
    Demo2["/demos/agent-ops"] -->|"/api/proxy/agent/*"| Render2["Flagship #2: FastAPI + LangGraph + PG16"]
    Demo3["/demos/screen-to-sop<br/>(4.5 MB Payload Budgeter)"] -->|"/api/proxy/sop/* (Hardened SSE)"| Render3["Flagship #3: FastAPI SSE + Gemini Vision"]
```

## Key Engineering Highlights
- **6-Layer AI-Native SSOT:** `AGENTS.md`, `docs/SPEC.md`, `docs/PROGRESS.md`, `docs/adr/`, executable Zod schemas (with localized `labelTh`/`valueTh` metrics), ESLint/Vitest CI, and `/llms.txt`.
- **1-File Extensibility:** Drop a new Markdown file into `content/projects/<slug>.md` to automatically add a card on `/`, generate `/projects/<slug>`, and index it into the `/chat` AI Copilot.
- **Bilingual (`EN/TH`) Hydration-Safe SSG & Static OG Cards:** Localized project summaries, collapsible 3-pillar demo explainers, and static `1200×630` `next/og` Open Graph cards across root and child routes.
- **Zero-Cold-Start AI Copilot (`/chat`):** Supports Thai, English, and Code-Mixed queries with 3-stage `$0` guardrails (`1 ms` Stage 0 prompt-injection block + lexical/token relevance gate + citation grounding), IP rate limiting, Tiered Gemini 3.x routing, and deterministic grounded fallback.
- **Same-Origin REST & Hardened SSE Demo Proxies:**
  - `/demos/rag-copilot` and `/demos/agent-ops` route through Next.js same-origin proxies (`/api/proxy/rag/*`, `/api/proxy/agent/*`) with zero direct browser calls to `*.onrender.com`.
  - `/demos/screen-to-sop` streams real-time Server-Sent Events (`3.62s` live 4-stage pipeline) through a hardened App Router streaming Route Handler (`/api/proxy/sop/*` with SSRF method+path allowlist, `X-Accel-Buffering: no`, and `4 MB` cap) paired with a client-side keyframe byte-budgeter (`2.75 MB` raw → `~3.7 MB` Base64 JSON safely under Vercel's `4.5 MB` serverless limit).

## Quickstart

```bash
npm install
cp .env.example .env.local
# Optional: set GEMINI_API_KEY in .env.local (works offline via deterministic fallback if unset)
npm run dev
```

## Verification

```bash
npm run verify
# Runs: eslint . && tsc --noEmit && vitest run && next build
# Verified: 43/43 Vitest · 17/17 Next.js routes · 0 console/CORS errors
```

## Adding a Future Project (1 Step)
1. Copy `content/projects/_TEMPLATE_project.md` to `content/projects/<your-slug>.md`.
2. Fill in the YAML frontmatter and architectural sections.
3. Run `npm test && npm run build` — Zod validates the schema, the homepage/case-study routes update automatically, and `/chat` immediately knows about the new project.
