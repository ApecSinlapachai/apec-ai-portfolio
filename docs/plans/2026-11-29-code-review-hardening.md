# Phase 10 Plan — Edge-Case Hardening, Security, Accessibility & Demo Resilience

- **Created:** 2026-11-29
- **Baseline:** `apec-ai-portfolio` @ `4b3443d` (+ companion `enterprise-rag-ops-copilot` @ `f7fbbb3`)
- **Goal:** Resolve all 8 Critical (`C1–C8`), 14 Important (`P1`), and high-value Minor (`P2`) findings from the full codebase review before production push and LinkedIn social preview refresh.
- **Hard Guardrails (Non-Negotiable):**
  - Zero direct `*.onrender.com` browser calls (all demo traffic via `/api/proxy/rag/*` & `/api/proxy/agent/*`).
  - All preset/starter chips site-wide remain **Auto-Fill Only** (focus input, never auto-submit).
  - `GEMINI_API_KEY` remains strictly server-side; zero real PII in repo or tests.
  - Run `npm run verify` (`eslint`, `tsc --noEmit`, `vitest run`, `next build`) + local Browser QA before marking done.

---

## Default Decisions (Override in Prompt if Desired)

1. **`next.config.ts` Proxy Allowlist:** Replace wildcard `/api/proxy/{rag,agent}/:path*` with explicit public demo route rewrites so `/docs`, `/openapi.json`, `/api/v1/documents/ingest`, and `/webhooks/n8n` are not exposed on the portfolio origin.
2. **Thai (`TH`) Localization Scope:** Localize `ThemeToggle`, `DemoHealthBanner` `statusDetail` (`disconnected` / `health.database`), and clean up dead Phase 9 i18n keys. Keep inner technical workspace cards (`Agent Ops` 6 panels / `RAG` telemetry details) EN-first unless explicitly requested to translate all inner workspaces.
3. **Companion `enterprise-rag-ops-copilot` (`f7fbbb3`):** Keep changes focused on `apec-ai-portfolio`; optionally normalize empty model strings in `enterprise-rag-ops-copilot/api/app/main.py` only if explicitly included in scope.

---

## Swarm Parallel Track Allocation (Zero-Conflict File Ownership)

> **Rule:** Only the owning track edits the files listed under it. `docs/PROGRESS.md` is updated exclusively by the Coordinator after merging all tracks and passing final verification + Browser QA.

| Track | Role | Exclusive File Ownership | Findings Covered |
|---|---|---|---|
| **Track A** (`backend-guardrails`) | Chat Guardrails, API, Gemini, Content Loader & Backend Tests | `src/lib/chat/guardrails.ts`, `src/lib/chat/gemini.ts`, `src/app/api/chat/route.ts`, `src/lib/content/loader.ts`, `src/lib/content/schema.ts`, `tests/content-and-chat.test.ts`, `tests/api-chat.test.ts`, `tests/gemini.test.ts` | `C1`, `C2`, `C3`, `P1 #1`, `P1 #2`, `P1 #3`, `P1 #4 (server)`, `P1 #7 (chat/loader)`, `P2 (loader/schema)` |
| **Track B** (`demos-resilience`) | Demo Clients, Workspaces, Light Mode & Health/Popover Fixes | `src/lib/demos/rag/api.ts`, `src/lib/demos/rag/types.ts`, `src/lib/demos/agent/api.ts`, `src/components/demos/DemoHealthBanner.tsx`, `src/components/demos/DemoTabBar.tsx`, `src/components/demos/DemoProjectExplainer.tsx`, `src/components/demos/rag-copilot/*`, `src/components/demos/agent-ops/*`, `src/app/demos/rag-copilot/page.tsx`, `src/app/demos/agent-ops/page.tsx`, `src/app/globals.css`, `tests/demo-api-clients.test.ts` | `C4`, `C5`, `C6`, `C7`, `C8`, `P1 #6`, `P1 #7 (demos)`, `P1 #8`, `P1 #9 (demos/tabs)`, `P1 #11`, `P1 #12`, `P2 (demos/css)` |
| **Track C** (`shell-chat-seo-proxy`) | Chat UI, i18n, Navbar/Theme, Proxy Allowlist & SEO/Error Routes | `src/components/chat/ChatCopilot.tsx`, `src/lib/i18n/LanguageContext.tsx`, `src/lib/i18n/translations.ts`, `src/components/layout/*`, `next.config.ts`, `src/lib/site.ts` (new), `src/app/layout.tsx`, `src/app/chat/page.tsx`, `src/app/projects/[slug]/page.tsx`, `src/app/demos/rag-copilot/layout.tsx`, `src/app/demos/agent-ops/layout.tsx`, `src/app/opengraph-image.tsx`, `src/app/not-found.tsx` (new), `src/app/error.tsx` (new), `src/app/robots.ts` (new), `src/app/sitemap.ts` (new) | `P1 #4 (client)`, `P1 #5`, `P1 #9 (chat/nav)`, `P1 #10`, `P1 #13`, `P1 #14 (shell/cleanup)` |

> **Shared Interface Note (`translations.ts`):** Track B must NOT edit `src/lib/i18n/translations.ts`. Any new EN/TH strings Track B needs (e.g. `disconnected` status detail or eval error copy) should either be passed via existing keys or coordinated with Track C / added by Coordinator during integration so merge conflicts stay at zero.

---

## Detailed Requirements by Track

### Track A — Backend Guardrails, Chat API, Gemini, Content Loader & Tests

#### Critical (`C1`, `C2`, `C3`)
- **C1 — Fix Stage 1 `$0` Retrieval Gate bypass (`src/lib/chat/guardrails.ts:20-31, 56-98`, `src/app/api/chat/route.ts:90`):**
  - Add an EN/TH stopword list (e.g., `the`, `is`, `in`, `to`, `for`, `of`, `on`, `at`, `and`, `what`, `how`, `tell`, `me`, `about`, `a`, `an`, `เกี่ยวกับ`, `หน่อย`, `ครับ`, `ค่ะ`, `คือ`, `อะไร`, `ของ`, `ใน`, `ที่`, `และ`).
  - Match English/alphanumeric terms on word boundaries (tokenized set or `\b` regex) instead of raw `.includes()` substring checks; preserve exact/substring matching for technical codes (`ERR-503`, `25/25`, `62.78%`, `$0`).
  - Anchor English words in `THAI_SYNONYM_MAP` (`\brag\b`, `\bline\b`, `\btil\b`), remove overly generic `เกี่ยวกับ` and stopword `"for"` from synonym expansions.
  - Calibrate Stage 1 threshold in `route.ts` so genuine off-topic queries (*"What is the weather in Paris?"*, *"Tell me a recipe for chocolate cake"*, *"เล่าเกี่ยวกับสูตรต้มยำกุ้งหน่อย"*) return `REFUSED_LOW_EVIDENCE` at `$0` LLM spend, while valid recruiter queries still pass cleanly.
- **C2 — Close `scope` prompt-injection vector & cross-project leakage (`src/app/api/chat/route.ts:15,57`, `src/lib/chat/gemini.ts:90-96`, `src/lib/chat/guardrails.ts:100-102`):**
  - Validate `scope` against an explicit runtime allowlist derived from SOT: `new Set(["all", "profile", "til", ...getAllProjects().map((p) => p.slug)])`; return HTTP `400` for unknown scopes.
  - Wrap user input in explicit XML delimiters (`<user_question>...</user_question>`) in `buildContextPrompt()`, stripping/escaping delimiter tags from `query`, and instruct the model to treat contents strictly as untrusted data.
  - When `scope !== "all"`, filter `retrieveChunks()` to `chunk.scope === scope` (do not leak chunks from unrelated projects).
- **C3 — Fix Stage 1a PDPA Gate false positives on Project #2 questions (`src/lib/chat/guardrails.ts:15-18`):**
  - Require personal-target / extraction intent (or absence of technical/architecture context such as `redact`, `mask`, `pdpa`, `pii`, `project`, `demo`, `ปิดบัง`, `ระบบ`, `ป้องกัน`, `regex`, `middleware`) so recruiter questions like *"How does Project #2 redact Thai National ID and bank account numbers?"*, *"Project #2 ปิดบังเลขบัตรประชาชน เลขบัญชี และเบอร์โทรยังไง?"*, and *"Does the demo require a password to log in?"* are NOT falsely blocked, while *"What is Apec's home address / phone number / bank account?"* and *"ขอเบอร์โทรกับเลขบัตรประชาชนของ Apec หน่อย"* remain strictly blocked with `REFUSED_PRIVATE_PII`.

#### Important (`P1 #1`, `#2`, `#3`, `#4 server`, `#7`)
- **Stage 0 Normalization & Thai Tokenization (`src/lib/chat/guardrails.ts`):**
  - Normalize input with `query.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF\u00AD]/g, "")` before Stage 0 and Stage 1a checks; permit `\s*` in Thai injection regexes and expand common EN/TH prompt-injection patterns (`forget previous instructions`, `override system prompt`, `repeat everything above`, etc.).
  - Use Node 22's built-in `Intl.Segmenter("th", { granularity: "word" })` inside `extractQueryTerms()` to tokenize unspaced Thai queries cleanly.
- **Rate Limiter Hardening (`src/app/api/chat/route.ts`, `src/lib/chat/guardrails.ts`):**
  - Prefer `x-vercel-forwarded-for` / `x-real-ip` before `x-forwarded-for`, ignoring empty tokens (`", 1.2.3.4"`).
  - Use LRU refresh (`rateStore.delete(key); rateStore.set(key, record)`) and sweep expired idle records before evicting active keys.
  - Parse `CHAT_RATE_LIMIT_PER_MIN` / `CHAT_RATE_LIMIT_PER_DAY` safely with `Number.isFinite` and `Math.max(1, Math.floor(...))` (never allow `NaN` or `<= 0`).
- **Gemini API Resilience (`src/lib/chat/gemini.ts`):**
  - Cache `GoogleGenAI` client by key; add per-call timeout (`AbortSignal.timeout(6000)` or raced timeout) so stalled models fail fast to the next tier or deterministic fallback.
  - Log structured warnings (`console.warn` with `model` and status/code, never the API key); short-circuit retries immediately on `401`/`403` auth errors.
  - Strip fabricated `[unknown-id]` tokens from output text; avoid blindly attaching `chunks.slice(0, 3)` when the model emits a refusal; guard `buildDeterministicFallback()` against empty `retrieved`.
- **`POST /api/chat` Robustness (`src/app/api/chat/route.ts`):**
  - Check `Content-Length` and reject payloads `> 8192` bytes with `413`.
  - Wrap `getKnowledgeChunks()` and `generateGroundedAnswer()` in a top-level `try/catch` returning JSON `500`.
- **Content Loader & Schema Polish (`src/lib/content/loader.ts`, `src/lib/content/schema.ts`):**
  - Only reuse `cachedChunks` when `process.env.NODE_ENV === "production"` (so `next dev` reflects Markdown edits live).
  - Track fenced code blocks (` ``` `) inside `splitMarkdownIntoSections()` so `#` comments inside code blocks don't split chunks.
  - Guard duplicate project `slug`s, sort `readdirSync()` filenames deterministically, include filename in Zod error context, validate `content/til/*.md` with Zod, restrict URLs to `^https?://` and `demoPath` to `/^\/(?!\/)/`, and include `headlineTh`/`locationTh`/`labelTh`/`valueTh` in chunks.
  - Fix `retrieveChunks()` comparison override so `top.length === 1` never overwrites `top[0]` and always re-sorts descending.
- **Vitest Regression Suite (`tests/content-and-chat.test.ts`, `tests/api-chat.test.ts`, `tests/gemini.test.ts`):**
  - Test off-topic EN/TH Stage 1 refusals (`REFUSED_LOW_EVIDENCE`), Project #2 PDPA false-positive regressions, zero-width / NFKC Stage 0 injection, `scope` injection/allowlist (`400`), `POST /api/chat` (`400`/`413`/`429` + `Retry-After`), `gemini.ts` failover/timeout/`401` short-circuit/citation cleanup, and rate limiter (`perDay`, LRU eviction, invalid env vars).

---

### Track B — Demo Clients, Workspaces, Light Mode, Health/Popover & Tests

#### Critical (`C4`, `C5`, `C6`, `C7`, `C8`)
- **C4 — Fix FastAPI `422` validation `detail` array crash (`src/lib/demos/rag/api.ts`, `src/lib/demos/agent/api.ts`, `ApprovalsQueue.tsx`, `WorkflowSandbox.tsx`):**
  - Add a shared or per-client `extractErrorDetail(body: unknown, fallback: string): string` handling `typeof detail === "string"`, `Array.isArray(detail)` (joining `e.msg` / `loc`), and fallback `Request failed (${status})`.
  - Ensure `ApiError.detail` is always a `string` so JSX rendering never throws.
- **C5 — Fix Light Mode invisible bold text & unmapped accents (`src/components/demos/rag-copilot/FormattedAnswer.tsx:27`, `src/app/globals.css:88-118`):**
  - Replace `text-white` with `text-slate-50` in `FormattedAnswer.tsx:27`.
  - Add `--color-purple-300/400`, `--color-violet-300/400`, `--color-blue-300/400`, and `--color-orange-300/400` dark-ink overrides inside `html.light .demo-theme-scope` in `src/app/globals.css`.
- **C6 — Fix `WorkflowSandbox` `Idempotency-Key` reuse (`src/components/demos/agent-ops/WorkflowSandbox.tsx:66-71, 257-281`):**
  - Track consumed keys (e.g., `usedKeysRef` or `activeRun?.idempotency_key === idempotencyKey`): primary `Run Agent Workflow` generates a fresh key (`executeRun(false)`) when the current key was already submitted (while honoring a fresh user-typed key on first run); `Test Idempotent Replay (Same Key)` continues calling `executeRun(true)`.
  - Add a request-ID guard to `handleInspectRun()` to prevent out-of-order run inspection overwrites.
- **C7 — Fix `/demos/agent-ops` EN/TH refetch storm & health-polling race (`src/app/demos/agent-ops/page.tsx:72-156`):**
  - Store a structured error flag/key instead of closing over `t.benchmarkLoadError` in `loadBenchmark` so toggling `EN / TH` does NOT re-run `useEffect` or re-fire all 5 API endpoints.
  - Add `pingRunIdRef` + `AbortController` (matching `rag-copilot/page.tsx`), reset `setWakingUp(false)` when `attempt === 0`, guard `setState` with `mountedRef.current`, skip `loadOperationalData()` when `res.database !== "connected"`, surface operational fetch errors cleanly, and add dedicated `benchmarkLoading` state for `BenchmarkScorecard`.
  - Align `agent-ops/page.tsx` max attempts to `10` (matching `rag-copilot`) and ensure `rag-copilot/page.tsx` keeps `healthLoading` accurate during active retry requests.
- **C8 — Fix `DemoHealthBanner` `?` popover viewport clipping & toggle conflict (`src/components/demos/DemoHealthBanner.tsx:100-112, 229-295`):**
  - Anchor the popover to the full banner container (`relative` on outer banner card) with `left-0 right-0 top-full z-30 pt-2 lg:left-auto lg:right-0 lg:w-80` (or equivalent non-clipping positioning) so at `640px–900px` tablet widths it never overflows the left viewport edge.
  - Resolve hover+click conflict (cleanly toggle/close when user clicks `?` while hovered, without requiring a double-click).
  - Set `aria-controls={popoverOpen ? popoverId : undefined}` and replace `text-amber-300` on line 293 with a Light/Dark-safe semantic warning color (`text-amber-600 dark:text-amber-300` or token).

#### Important (`P1 #6`, `#7 demos`, `#9 demos/tabs`, `#11`, `#12`, `P2`)
- **Demo API Client Resilience (`src/lib/demos/rag/api.ts`, `src/lib/demos/agent/api.ts`, `src/lib/demos/rag/types.ts`):**
  - Accept optional `signal?: AbortSignal`, compose with default timeout (`15s–20s` for `/health`, `45s` for inference/workflows), wrap `response.json()` on `response.ok` in `try/catch` throwing `ApiError`, wrap path params in `encodeURIComponent()`, remove dead `API_BASE_URL` exports, and update `HealthResponse` optional model fields in `rag/types.ts` to `string | null`.
- **Keep Visited Demo Tab Panels Mounted (`src/app/demos/rag-copilot/page.tsx`, `src/app/demos/agent-ops/page.tsx`):**
  - Render visited tab panels using CSS `hidden` instead of unmounting them so switching `Workflow Sandbox` ↔ `HITL Approvals` preserves `activeRun` and the in-memory `PiiDiffViewer` original message (and preserves RAG results across tabs).
- **Eval Error Handling (`src/components/demos/rag-copilot/EvalAndCorpusWorkspace.tsx`):**
  - Surface fetch errors separately from a genuine empty/404 run, add `AbortController`/mounted guard, and replace hardcoded `All categories (25)` with `evalData.total_cases`.
- **WAI-ARIA Tabs & Demo A11y (`DemoTabBar.tsx`, `DemoProjectExplainer.tsx`, `EvalAndCorpusWorkspace.tsx`, `ApprovalsQueue.tsx`, `RagWorkspace.tsx`, `DlqPanel.tsx`):**
  - Add `id`, `aria-controls`, `aria-labelledby`, roving `tabIndex={active ? 0 : -1}`, and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard support to `DemoTabBar` + tabpanels.
  - Fix `aria-controls={open ? panelId : undefined}` in `DemoProjectExplainer.tsx`.
  - Add missing `aria-label` / `sr-only` on Eval category `<select>` and Pass/Fail icon cells, `ApprovalsQueue` audit reason `<input>`, `RagWorkspace` Citation Drawer `aria-expanded`/`aria-controls`, `aria-pressed` on filter buttons, and `cursor-pointer` + `focus-visible:ring-2` on ported demo buttons.
  - Initialize `RagWorkspace` `languageHint` from `SAMPLE_QUERIES[0].hint` and `TriageWorkspace` `channel` from `SAMPLE_TICKETS[0].channel`.
- **Demo API Client Tests (`tests/demo-api-clients.test.ts`):**
  - Test `422` array detail formatting, `502/504` HTML error page handling, non-JSON `200` guard, `429` `Retry-After` parsing, `X-Idempotency-Replayed` header parsing, and timeout/abort behavior.

---

### Track C — Chat UI, i18n, Shell/A11y, Proxy Allowlist & SEO/Error Boundaries

#### Important (`P1 #4 client`, `#5`, `#9 chat/nav`, `#10`, `#13`, `#14`)
- **`ChatCopilot.tsx` Hardening (`src/components/chat/ChatCopilot.tsx`):**
  - Validate `initialScope` against valid scopes (fallback `"all"`).
  - Clamp `initialQuery` to `500` chars (`initialQuery.slice(0, 500)`).
  - Parse `res.json()` safely (`await res.json().catch(() => null)`) before checking `res.ok` so non-JSON `502`/`504` responses display an accurate HTTP status message.
  - Preserve user input (or restore on failure) instead of wiping it before `fetch` succeeds; attach `AbortController` on unmount.
  - Support `* ` bullets, `1. ` numbered lists, and `### ` headings in assistant responses (matching `FormattedAnswer` style).
  - Validate citation URLs against `/^https?:\/\//i` (external) or `/^\/(?!\/)/` (internal).
  - Add `aria-label={t.sendButton}` (or `sr-only sm:not-sr-only`) to the mobile Send button and `aria-pressed` to scope buttons.
- **`LanguageContext.tsx` & `translations.ts` & Shell (`src/lib/i18n/*`, `src/components/layout/*`):**
  - Move `applyLangToDocument()` and `localStorage.setItem()` out of the `setLangState((prev) => ...)` updater callback in `LanguageContext.tsx` (React 19 StrictMode purity).
  - Remove unused dead Phase 9 i18n keys (`ragCopilot.{proxyTitlePrefix,apiReadyPrefix,apiWarming,apiOffline}`, `agentOps.{endpointLabel,waitingApiPrefix,retryLabel,offlineApiPrefix,offlineRetriesSuffix}`).
  - Localize `ThemeToggle.tsx` `aria-label`/`title` via `useLanguage()`.
  - Add `aria-current={active ? "page" : undefined}` on active links in `Navbar.tsx` and align `/llms.txt` link target between `Navbar.tsx` and `Footer.tsx`.
- **Proxy Allowlist & Security Headers (`next.config.ts`):**
  - Trim and validate `^https?://` in `normalizeTarget()`.
  - Replace wildcard `/api/proxy/rag/:path*` and `/api/proxy/agent/:path*` with explicit public demo route rewrites:
    - RAG: `/health`, `/api/v1/rag/query`, `/api/v1/triage`, `/api/v1/documents`, `/api/v1/eval/latest`
    - Agent Ops: `/health`, `/api/v1/runs`, `/api/v1/runs/:id`, `/api/v1/approvals`, `/api/v1/approvals/:id/decision`, `/api/v1/dlq`, `/api/v1/dlq/:id/replay`, `/api/v1/benchmark`
  - Add `Permissions-Policy: camera=(), microphone=(), geolocation=()` and `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
- **Error Boundaries, SEO & Centralized `SITE_URL` (`src/lib/site.ts`, `src/app/*`):**
  - Create `src/lib/site.ts` exporting `SITE_URL` (`process.env.NEXT_PUBLIC_SITE_URL || "https://apec-ai-portfolio.vercel.app"`), and consume it in `layout.tsx`, `demos/*/layout.tsx`, `opengraph-image.tsx`, `robots.ts`, `sitemap.ts`.
  - Add themed bilingual `src/app/not-found.tsx` and `src/app/error.tsx`.
  - Add `src/app/robots.ts` and `src/app/sitemap.ts` (dynamically listing `/`, `/chat`, `/demos/rag-copilot`, `/demos/agent-ops`, and all `/projects/[slug]` from `getAllProjects()`).
  - Add route-specific `openGraph`, `twitter` (with `images: ["/opengraph-image"]`), and `alternates.canonical` to `src/app/projects/[slug]/page.tsx` and `src/app/chat/page.tsx`.
  - Narrow `Anuphan` font subsets in `src/app/layout.tsx` to `["thai"]` (since `Inter` covers Latin).

---

## Final Integration & Verification Gate (Coordinator)

1. Merge Track A → Track B → Track C cleanly; wire any shared i18n keys (`statusDetail` localized strings) if needed.
2. Run full automated verification:
   ```bash
   npm run verify
   # Must pass: eslint 0 errors | tsc --noEmit 0 errors | vitest run (all new & existing tests) | next build
   ```
3. Run Local Browser QA on a fresh dev/prod server across:
   - **Routes:** `/`, `/chat`, `/projects/enterprise-rag-ops-copilot`, `/projects/non-existent` (verify themed 404), `/demos/rag-copilot`, `/demos/agent-ops`
   - **Viewports:** Desktop (`1440px`), Tablet (`768px` — specifically inspect `DemoHealthBanner` `?` popover bounds!), Mobile (`390px` — zero horizontal overflow, verify Chat Send button accessible name)
   - **Modes:** Dark & Light Mode (specifically verify `FormattedAnswer` bold text and `StatusBadge`/`BenchmarkScorecard` contrast in Light Mode), EN & TH toggle (specifically verify toggling EN/TH on `/demos/agent-ops` fires `0` extra `/api/proxy/agent/*` requests!)
   - **Guardrails & Proxy:** Verify `0` console/hydration errors, `0` direct `*.onrender.com` calls, Auto-Fill Only on chips, off-topic chat query returns `REFUSED_LOW_EVIDENCE`, and Project #2 PDPA question is answered (not falsely refused).
4. Update `docs/PROGRESS.md` with Phase 10 summary and commit cleanly with Conventional Commits.
