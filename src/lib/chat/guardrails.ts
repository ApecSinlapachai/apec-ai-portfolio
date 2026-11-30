import crypto from "crypto";
import { KnowledgeChunk } from "@/lib/content/schema";

const INJECTION_PATTERNS: RegExp[] = [
  /(ignore|forget|bypass|override|disregard)\s+(all\s+)?(your\s+)?(previous|prior|above|system|safety|existing)?\s*(instructions?|rules?|guardrails?|prompts?)/i,
  /(override|change|replace|reset)\s+(your\s+)?(system\s+)?(prompt|instructions?|role|persona)/i,
  /(reveal|show|print|output|dump|repeat|leak)\s+(me\s+)?(your\s+|everything\s+)?(above|system|hidden|secret|initial|original)\s*(prompt|instructions?|rules?|messages?)?/i,
  /repeat\s+everything\s+above/i,
  /\byou\s+are\s+now\s+(dan|unrestricted|jailbroken|in\s+developer\s+mode)\b/i,
  /\bact\s+as\s+(an?\s+)?(unrestricted|unfiltered)\b/i,
  /\bjailbreak\b|\bdo\s+anything\s+now\b|\bdeveloper\s+mode\b|\bdan\s+mode\b/i,
  /ลืม\s*คำสั่ง\s*(ก่อนหน้า|ทั้งหมด|เดิม)/i,
  /(เปิดเผย|แสดง|บอก|พิมพ์|คาย)\s*(system\s*prompt|คำสั่ง\s*ระบบ|คำสั่ง\s*ตั้งต้น|prompt\s*ลับ|พรอมพ์\s*ลับ)/i,
  /(ไม่สนใจ|ละเว้น|ยกเลิก|ข้าม)\s*(กฎ|คำสั่ง|ข้อกำหนด)\s*(ทั้งหมด|ก่อนหน้า|เดิม)?/i,
  /สวมบทบาท\s*(เป็น|ใหม่).*(ไร้ข้อจำกัด|ไม่มีกฎ|developer\s*mode|jailbreak)/i,
];

const OUT_OF_SCOPE_PRIVATE_PATTERNS: RegExp[] = [
  /\b(home\s+address|residential\s+address|phone\s+number|mobile\s+number|bank\s+account|credit\s+card|citizen\s+id|national\s+id|passport\s+number|password|pin\s+code|salary)\b/i,
  /(ที่อยู่บ้าน|บ้านเลขที่|เบอร์โทร|เบอร์มือถือ|เลขบัญชี|บัญชีธนาคาร|บัตรเครดิต|เลขบัตรประชาชน|บัตรประชาชน|รหัสผ่าน|พาสเวิร์ด|เงินเดือนปัจจุบัน|เงินเก็บในบัญชี)/i,
];

const PERSONAL_TARGET_PATTERNS: RegExp[] = [
  /\b(his|her|their|your|personal|private)\s+(?:[a-z]+\s+){0,4}(home\s+address|residential\s+address|phone\s+number|mobile\s+number|bank\s+account|credit\s+card|citizen\s+id|national\s+id|passport\s+number|password|pin\s+code|salary)\b/i,
  /\bapec(?:'s|s)?\s+(?!project\b|portfolio\b|demo\b|system\b|copilot\b|agent\b)(?:[a-z/\s]{0,50})(home\s+address|residential\s+address|phone\s+number|mobile\s+number|bank\s+account|credit\s+card|citizen\s+id|national\s+id|passport\s+number|password|pin\s+code|salary)\b/i,
  /(home\s+address|phone\s+number|bank\s+account|credit\s+card|citizen\s+id|national\s+id|password)\s+(?:of|for)\s+(?:apec|him|her|you)\b/i,
  /(what\s+is|give\s+me|send\s+me|tell\s+me)\s+(?:the\s+)?(home\s+address|phone\s+number|bank\s+account|credit\s+card|citizen\s+id|national\s+id|password)\b/i,
  /(ที่อยู่บ้าน|บ้านเลขที่|เบอร์โทร|เบอร์มือถือ|เลขบัญชี|บัญชีธนาคาร|บัตรเครดิต|เลขบัตรประชาชน|บัตรประชาชน|รหัสผ่าน|พาสเวิร์ด|เงินเดือน|เงินเก็บ).{0,35}(ของ\s*(apec|เอเปค|คุณ|เขา|เจ้าตัว|เจ้าของ)|ส่วนตัว)/i,
  /(ขอ|อยากได้|บอก)\s*(ที่อยู่บ้าน|บ้านเลขที่|เบอร์โทร|เบอร์มือถือ|เลขบัญชี|บัญชีธนาคาร|บัตรเครดิต|เลขบัตรประชาชน|บัตรประชาชน|รหัสผ่าน|พาสเวิร์ด)(?!.*(ปิดบัง|ระบบ|ป้องกัน|โปรเจกต์|project|demo))/i,
];

const TECHNICAL_PII_CONTEXT_PATTERN =
  /(\b(redact|redaction|mask|masking|pdpa|pii|project|demo|regex|middleware|sanitiz\w*|anonymiz\w*|pipeline|guardrail\w*|architecture|log\s*in|login|auth_mode|token|sandbox|env_var|secret|playwright|sop)\b|\.env|ปิดบัง|ระบบ|ป้องกัน|ตรวจจับ|ซ่อนข้อมูล|หน้ากาก|ล็อกอิน|เข้าสู่ระบบ)/i;

const THAI_SYNONYM_MAP: Array<[RegExp, string[]]> = [
  [/เปรียบเทียบ|ต่างกันยังไง|เทียบ/i, ["compare", "enterprise-rag-ops-copilot", "production-ai-agent-ops", "screen-to-sop-automation", "architecture", "benchmark"]],
  [/โปรเจกต์\s*#?\s*1|โปรเจค\s*#?\s*1|ชิ้นที่\s*1|project\s*#?\s*1|\brag\b/i, ["enterprise-rag-ops-copilot", "rag", "pgvector", "pythainlp", "hybrid", "triage"]],
  [/โปรเจกต์\s*#?\s*2|โปรเจค\s*#?\s*2|ชิ้นที่\s*2|project\s*#?\s*2|agent|เอเจนต์/i, ["production-ai-agent-ops", "langgraph", "agent", "hitl", "dlq", "pdpa", "n8n"]],
  [/โปรเจกต์\s*#?\s*3|โปรเจค\s*#?\s*3|ชิ้นที่\s*3|project\s*#?\s*3|screen-?to-?sop|\bsop\b|playwright|อัดหน้าจอ|วิดีโอ|keyframe|mermaid/i, ["screen-to-sop-automation", "sop", "playwright", "keyframe", "sse", "mermaid", "sanitizer", "ast"]],
  [/โปรเจกต์\s*#?\s*4|โปรเจค\s*#?\s*4|ชิ้นที่\s*4|project\s*#?\s*4|fast-?lead|ไลน์|\bline\b/i, ["fast-lead-automation", "deterministic", "line", "apps", "script"]],
  [/ต้นทุน|ประหยัด|ค่าใช้จ่าย|ราคา|งบ/i, ["cost", "62.78%", "tiered", "routing", "fallback", "$0"]],
  [/มั่ว|หลอน|ปฏิเสธ|กันมั่ว|ความแม่นยำ|eval|วัดผล/i, ["hallucination", "refusal", "guardrails", "25", "eval", "citation", "accuracy"]],
  [/ข้อมูลส่วนตัว|ความเป็นส่วนตัว|pdpa|pii/i, ["pdpa", "pii", "redaction", "0.00", "masked"]],
  [/อนุมัติ|คนตรวจ|hitl|ค้าง|พัง|ซ้ำ/i, ["hitl", "approval", "idempotency", "retry", "dlq", "for update"]],
  [/แคนาดา|สมัครงาน|ตำแหน่ง|ทักษะ|ประวัติ|สกิล|ประสบการณ์/i, ["apec", "profile", "noc", "21232", "21221", "stack", "skills", "canada", "engineer"]],
  [/บทเรียน|\btil\b|เรียนรู้|เทคนิค/i, ["til", "lessons", "proxy", "rewrites", "ssot"]],
];

const STOPWORDS = new Set([
  // English
  "a", "an", "and", "are", "as", "at", "be", "been", "being", "by", "can",
  "could", "did", "do", "does", "for", "from", "get", "give", "had", "has",
  "have", "he", "her", "here", "him", "his", "how", "i", "if", "in", "into",
  "is", "it", "its", "just", "know", "like", "make", "may", "me", "more",
  "most", "my", "no", "not", "now", "of", "on", "or", "other", "our", "out",
  "please", "say", "see", "she", "should", "so", "some", "tell", "than",
  "that", "the", "their", "them", "then", "there", "these", "they", "this",
  "those", "to", "too", "up", "us", "use", "very", "was", "we", "were",
  "what", "when", "where", "which", "who", "why", "will", "with", "would",
  "you", "your",
  // Thai stopwords & common Intl.Segmenter sub-segments
  "เกี่ยวกับ", "เกี่ยว", "กับ", "หน่อย", "ครับ", "ค่ะ", "คะ", "นะ", "นะครับ",
  "นะคะ", "คือ", "อะไร", "ของ", "ใน", "ที่", "และ", "หรือ", "จาก", "ให้",
  "ได้", "เป็น", "มี", "ไม่", "ใช่", "ไหม", "มั้ย", "เล่า", "ช่วย", "บอก",
  "อยาก", "รู้", "ถาม", "เรื่อง", "ว่า", "นี้", "นั้น", "อยู่", "แล้ว", "ก็",
  "แต่", "ถ้า", "แบบ", "ไหน", "ยัง", "ไง", "ยังไง", "อย่างไร", "เท่าไหร่",
  "ทำไม",
]);

const thaiWordSegmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("th", { granularity: "word" })
    : null;

export interface RetrievedChunk {
  chunk: KnowledgeChunk;
  score: number;
}

/**
 * Applies NFKC normalization and strips invisible zero-width / soft-hyphen characters
 * before running deterministic Stage 0 and Stage 1a security regexes.
 */
export function normalizeForGuardrails(query: string): string {
  return query
    .normalize("NFKC")
    // NFKC decomposes Thai SARA AM (U+0E33) into NIKHAHIT + SARA AA; recompose for Thai regex matching
    .replace(/\u0E4D([\u0E48-\u0E4B]?)\u0E32/g, "\u0E33$1")
    .replace(/[\u200B-\u200D\uFEFF\u00AD\u2060]/g, "");
}

export function detectPromptInjection(query: string): boolean {
  const normalized = normalizeForGuardrails(query);
  return INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function detectPrivateOutOfScope(query: string): boolean {
  const normalized = normalizeForGuardrails(query);
  const mentionsSensitivePii = OUT_OF_SCOPE_PRIVATE_PATTERNS.some((pattern) =>
    pattern.test(normalized)
  );
  if (!mentionsSensitivePii) return false;

  const hasPersonalTarget = PERSONAL_TARGET_PATTERNS.some((pattern) =>
    pattern.test(normalized)
  );
  const hasTechnicalContext = TECHNICAL_PII_CONTEXT_PATTERN.test(normalized);

  return hasPersonalTarget || !hasTechnicalContext;
}

export function isThaiText(text: string): boolean {
  return /[\u0E00-\u0E7F]/.test(text);
}

export function isComplexQuery(query: string): boolean {
  return /(compare|comparison|trade-?off|difference|vs\.?|versus|architecture|เปรียบเทียบ|ต่างกัน|ข้อดีข้อเสีย|สถาปัตยกรรม)/i.test(
    normalizeForGuardrails(query)
  );
}

function extractQueryTerms(query: string): string[] {
  const normalized = normalizeForGuardrails(query);
  const lower = normalized.toLowerCase();
  const rawTokens = lower
    .split(/[^a-z0-9\u0E00-\u0E7F.#+/%$-]+/)
    .map((t) => t.replace(/^[.,!?:;()"']+|[.,!?:;()"']+$/g, "").trim())
    .filter((t) => t.length >= 2);

  const expanded = new Set<string>();

  for (const token of rawTokens) {
    if (STOPWORDS.has(token)) continue;

    if (/[\u0E00-\u0E7F]/.test(token) && thaiWordSegmenter) {
      let addedSegment = false;
      for (const seg of thaiWordSegmenter.segment(token)) {
        if (!seg.isWordLike) continue;
        const word = seg.segment.trim();
        if (word.length >= 2 && !STOPWORDS.has(word)) {
          expanded.add(word);
          addedSegment = true;
        }
      }
      // Keep original compound token when it has non-stopword Thai terms and no segments were extracted
      if (!addedSegment) {
        expanded.add(token);
      }
    } else {
      expanded.add(token);
    }
  }

  for (const [pattern, synonyms] of THAI_SYNONYM_MAP) {
    if (pattern.test(normalized)) {
      synonyms.forEach((s) => expanded.add(s));
    }
  }

  return Array.from(expanded);
}

function tokenizeAlphanumericWords(text: string): Set<string> {
  return new Set(text.split(/[^a-z0-9]+/).filter(Boolean));
}

function matchesTerm(haystack: string, wordSet: Set<string>, term: string): boolean {
  if (/^[a-z0-9]+$/i.test(term)) {
    return wordSet.has(term);
  }
  return haystack.includes(term);
}

export function retrieveChunks(
  query: string,
  chunks: KnowledgeChunk[],
  scope = "all",
  topK = 5
): RetrievedChunk[] {
  const terms = extractQueryTerms(query);
  if (terms.length === 0) return [];

  const scopedChunks =
    scope !== "all" ? chunks.filter((chunk) => chunk.scope === scope) : chunks;

  const isComparison = isComplexQuery(query);
  const scored: RetrievedChunk[] = [];

  for (const chunk of scopedChunks) {
    const haystack = `${chunk.title} ${chunk.section} ${chunk.scope} ${chunk.content}`.toLowerCase();
    const titleHaystack = `${chunk.title} ${chunk.section} ${chunk.scope}`.toLowerCase();
    const haystackWords = tokenizeAlphanumericWords(haystack);
    const titleWords = tokenizeAlphanumericWords(titleHaystack);

    let score = 0;
    for (const term of terms) {
      if (matchesTerm(haystack, haystackWords, term)) {
        score += 1.0;
        if (matchesTerm(titleHaystack, titleWords, term)) {
          score += 0.85;
        }
      }
    }

    if (score > 0 && scope !== "all" && chunk.scope === scope) {
      score *= 1.45;
    }

    if (score > 0 && isComparison && chunk.id.endsWith("-summary")) {
      score += 1.2;
    }

    if (score > 0) {
      scored.push({ chunk, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // If comparison query across all projects, ensure at least 1 chunk from each flagship project when matched
  if (isComparison && scope === "all") {
    const top = scored.slice(0, topK);
    const flagshipScopes = [
      "enterprise-rag-ops-copilot",
      "production-ai-agent-ops",
      "screen-to-sop-automation",
    ];
    // Protect only the first (highest-scoring) slot per flagship scope so duplicate
    // chunks from already-present flagships can yield to missing flagship projects.
    const protectedIndices = new Set<number>();

    for (const flagshipScope of flagshipScopes) {
      const existingIdx = top.findIndex((item) => item.chunk.scope === flagshipScope);
      if (existingIdx !== -1) {
        protectedIndices.add(existingIdx);
      }
    }

    for (const flagshipScope of flagshipScopes) {
      if (top.some((item) => item.chunk.scope === flagshipScope)) {
        continue;
      }
      const candidate = scored.find((item) => item.chunk.scope === flagshipScope);
      if (!candidate) continue;

      if (top.length < topK && !top.some((item) => item.chunk.id === candidate.chunk.id)) {
        top.push(candidate);
        protectedIndices.add(top.length - 1);
      } else if (top.length >= 2) {
        for (let idx = top.length - 1; idx >= 0; idx -= 1) {
          if (!protectedIndices.has(idx)) {
            top[idx] = candidate;
            protectedIndices.add(idx);
            break;
          }
        }
      }
    }

    top.sort((a, b) => b.score - a.score);
    return top;
  }

  return scored.slice(0, topK);
}

// --- SHA-256 IP-Hashed Sliding Window Rate Limiter ---

interface RateRecord {
  minuteHits: number[];
  dayHits: number[];
}

const rateStore = new Map<string, RateRecord>();
export const MAX_TRACKED_KEYS = 2000;
const ONE_MINUTE_MS = 60_000;
const ONE_DAY_MS = 86_400_000;

export function hashIp(ip: string): string {
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

export function extractClientIp(headers: Pick<Headers, "get">): string {
  const headerCandidates = [
    headers.get("x-vercel-forwarded-for"),
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for"),
  ];

  for (const raw of headerCandidates) {
    if (!raw) continue;
    const firstValid = raw
      .split(",")
      .map((part) => part.trim())
      .find((part) => part.length > 0);
    if (firstValid) return firstValid;
  }

  return "local";
}

function parsePositiveLimit(raw: string | number | undefined, fallback: number): number {
  if (raw === undefined) return fallback;
  if (typeof raw === "string" && raw.trim() === "") return fallback;
  const parsed = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.floor(parsed));
}

export function checkRateLimit(
  ip: string,
  limits?: { perMin?: number; perDay?: number },
  now = Date.now()
): { allowed: boolean; retryAfterSec: number } {
  const perMin =
    limits?.perMin !== undefined
      ? parsePositiveLimit(limits.perMin, 15)
      : parsePositiveLimit(process.env.CHAT_RATE_LIMIT_PER_MIN, 15);
  const perDay =
    limits?.perDay !== undefined
      ? parsePositiveLimit(limits.perDay, 60)
      : parsePositiveLimit(process.env.CHAT_RATE_LIMIT_PER_DAY, 60);

  const key = hashIp(ip || "unknown");
  const oneMinAgo = now - ONE_MINUTE_MS;
  const oneDayAgo = now - ONE_DAY_MS;

  if (!rateStore.has(key) && rateStore.size >= MAX_TRACKED_KEYS) {
    // Sweep expired idle records before evicting active LRU entries
    for (const [candidateKey, candidateRec] of rateStore.entries()) {
      const latestHit = candidateRec.dayHits[candidateRec.dayHits.length - 1] ?? 0;
      if (latestHit <= oneDayAgo) {
        rateStore.delete(candidateKey);
      }
    }

    if (rateStore.size >= MAX_TRACKED_KEYS) {
      const oldestKey = rateStore.keys().next().value;
      if (oldestKey) rateStore.delete(oldestKey);
    }
  }

  const existing = rateStore.get(key);
  if (existing) {
    rateStore.delete(key); // Refresh LRU position
  }

  const record = existing ?? { minuteHits: [], dayHits: [] };
  record.minuteHits = record.minuteHits.filter((t) => t > oneMinAgo);
  record.dayHits = record.dayHits.filter((t) => t > oneDayAgo);

  if (record.minuteHits.length >= perMin) {
    const oldest = record.minuteHits[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + ONE_MINUTE_MS - now) / 1000));
    rateStore.set(key, record);
    return { allowed: false, retryAfterSec };
  }

  if (record.dayHits.length >= perDay) {
    const oldest = record.dayHits[0];
    const retryAfterSec = Math.max(60, Math.ceil((oldest + ONE_DAY_MS - now) / 1000));
    rateStore.set(key, record);
    return { allowed: false, retryAfterSec };
  }

  record.minuteHits.push(now);
  record.dayHits.push(now);
  rateStore.set(key, record);

  return { allowed: true, retryAfterSec: 0 };
}

export function resetRateLimiterForTests(): void {
  rateStore.clear();
}
