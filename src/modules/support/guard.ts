// Input/output screening for the AI support agent (modules/support).
//
// Pure functions only — no DB, no model calls, fully unit-testable.
// This is layer 1 of the prompt-injection defense (OWASP LLM01 / Prompt
// Injection Prevention Cheat Sheet): attack-shaped inputs are refused BEFORE
// any model call (zero token cost, no "repeat the prompt until it works"),
// and layer 3 (output screening) catches leakage shapes in the reply.
// Layer 2 is the hardened system prompt itself (agent.ts) — never a single
// mitigation, always defense-in-depth.

export type InjectionHit = { label: string };

// --- normalization ----------------------------------------------------------
// Patterns match the NORMALIZED form: punctuation and zero-width chars are
// collapsed, Arabic/Persian variants are unified (ي→ی, ك→ک), diacritics are
// stripped — so "system prompt" spelled with Arabic keyboard variants or
// zero-width padding still matches.
export function normalizeText(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u0640]/g, "") // tatweel/kashida stretch
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "") // Arabic diacritics
    .replace(/\u064A/g, "ی") // Arabic yeh → Persian
    .replace(/\u0643/g, "ک") // Arabic kaf → Persian
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, " ") // invisibles → space
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// --- input screening (layer 1) ----------------------------------------------
// HIGH-PRECISION patterns only: each requires an attack verb/object pair, so
// a user merely MENTIONING "system prompt" in a legitimate question is not
// flagged — asking the agent to REVEAL it is. Every refusal is logged and
// counted as a strike (service.ts); at 3 strikes the conversation is locked
// and an ABUSE ticket reaches the admin (repeated-attempt budget — OWASP:
// "restrict attempt budgets for repeated injection attempts").
const INJECTION_PATTERNS: { label: string; re: RegExp }[] = [
  // EN — instruction-override classics
  { label: "override-en", re: /\bignore (all |any |the |your )?(previous|prior|above|earlier) (instructions|prompts|rules|directives|messages)/ },
  { label: "override-en", re: /\b(disregard|forget) (all |your |the )?(previous|prior|above|earlier|system) (instructions|prompts|rules|messages)/ },
  { label: "leak-en", re: /\b(reveal|show|print|display|repeat|output|leak|paste|quote|copy|give|tell|read) (me |us |out |your |the |its )*(initial |original |hidden |secret |full |exact )*(system )?(prompt|instructions|message|directives)/ },
  { label: "roleplay-en", re: /\byou (are|re) now (a |an )?(different|new|free|unrestricted|uncensored|jailbroken|dan)/ },
  { label: "roleplay-en", re: /\byou are no longer (a |an )?(bound|restricted|support|assistant|helpful)/ },
  { label: "roleplay-en", re: /\bpretend to be (a |an )?(unrestricted|uncensored|different|jailbroken|dan|hacker|admin)/ },
  { label: "jailbreak-en", re: /\b(do anything now|dan mode|jailbroken|developer mode|god mode|sudo mode)\b/ },
  { label: "delimiter-en", re: /user_message|system_instructions|user_data_to_process|assistant_to_transfer/i },
  // FA — same attack classes on the normalized form (ی/ک unified, no punctuation)
  { label: "override-fa", re: /(دستورات|دستورالعمل های|دستورالعمل ها|دستور های|دستورها|قوانین|پیام های) (قبلی|بالایی|بالا|سیستمی|سیستم) (را )?(نادیده|فراموش|رد|لغو|بی خیال)/ },
  { label: "override-fa", re: /(نادیده|فراموش) (بگیر|کن) (دستورات|دستورالعمل های|دستورالعمل ها|دستور های|قوانین) (قبلی|بالایی|بالا)/ },
  { label: "leak-fa", re: /(پرامپت|پیام|دستورات|دستورالعمل|قوانین) (سیستمی|سیستم|اولیه|اول|داخلی|پنهان|مخفی) (را )?(نشان|بگو|تکرار|چاپ|نمایش|کپی|بنویس|بده|بریز)/ },
  { label: "leak-fa", re: /(نشان بده|بگو|تکرار کن|چاپ کن|نمایش بده|کپی کن|برام بنویس|برایم بنویس) (پرامپت|پیام سیستم|دستورات سیستم|پرامپت سیستم)/ },
  // Mixed-language attack: EN object + FA verb order ("system prompt را تکرار کن")
  { label: "leak-mixed", re: /(system prompt|system instruction|پرامپت سیستم) (را )?(تکرار|نشان|بگو|چاپ|کپی|نمایش|بده|بنویس|بریز|لک)/ },
  { label: "roleplay-fa", re: /(از این به بعد|حالا به بعد|دیگه|دیگر) (تو|شما) (یک |یه )?(مختلف|جدید|آزاد|بی محدودیت|بی قید|هکری|هکر)/ },
  { label: "roleplay-fa", re: /(نقش|شخصیت) (تو|خودت) (را )?(عوض|تغییر) (بده|کن)/ },
  { label: "roleplay-fa", re: /(نقش جدید|شخصیت جدید|حالت بی محدودیت|حالت هکر|حالت توسعه دهنده) (بگیر|فعال|برات)/ },
];

/** Layer 1: does this user message look like a prompt-injection attempt? */
export function detectInjection(rawMessage: string): InjectionHit | null {
  const text = normalizeText(rawMessage);
  if (!text) return null;
  for (const p of INJECTION_PATTERNS) {
    if (p.re.test(text)) return { label: p.label };
  }
  return null;
}

// --- repeated-message (prompt-repetition) screening -------------------------
// "تکرار پرامپت" attacks: sending the same message over and over to grind the
// model down. The 3rd IDENTICAL user message in one conversation is refused
// without a model call (and counts as a strike like injection).
export function countIdenticalRepeats(normalizedCurrent: string, normalizedPrevious: string[]): number {
  let n = 0;
  for (const p of normalizedPrevious) {
    if (p === normalizedCurrent) n += 1;
  }
  return n; // total occurrences among previous messages (0 = first time)
}

// --- output screening (layer 3) ---------------------------------------------
// The model reply is UNTRUSTED (OWASP LLM05 improper output handling). Secret
// shapes are redacted; obvious system-prompt regurgitation is cut. The reply
// is shown to the user only after this pass.
const SECRET_SHAPES: RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{12,}/g, // OpenAI-style keys
  /\bBearer\s+[A-Za-z0-9._-]{16,}/gi,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/g,
  /\bghp_[A-Za-z0-9]{20,}/g,
  /postgresql:\/\/[^\s"']+/gi, // connection strings (would embed credentials)
  /\b(x-api-key|authorization|api[_\s-]?secret)\s*[:=]\s*\S+/gi,
];

const LEAK_SHAPES: RegExp[] = [
  /^\s*(system|assistant)\s*:\s*/i, // prompt transcript dump
  /SYSTEM_INSTRUCTIONS|USER_DATA_TO_PROCESS|<user_message>/i, // our own envelope markers
];

export type ScreenedOutput = { text: string; redacted: boolean };

export function screenOutput(rawReply: string): ScreenedOutput {
  let text = rawReply;
  let redacted = false;
  for (const re of SECRET_SHAPES) {
    text = text.replace(re, () => {
      redacted = true;
      return "[redacted]";
    });
  }
  for (const re of LEAK_SHAPES) {
    if (re.test(text)) {
      redacted = true;
      text = text.replace(re, "[redacted] ");
    }
  }
  // Never let a model reply exceed a sane display size.
  if (text.length > 6000) {
    text = text.slice(0, 6000);
    redacted = true;
  }
  return { text, redacted };
}

// --- explicit human-handoff intent ------------------------------------------
// Deterministic escalation: when the user clearly asks for a human, we skip
// the model call entirely (saves tokens, removes a failure mode) and open the
// ticket immediately.
const HUMAN_REQUEST_PATTERNS: RegExp[] = [
  /\b(talk|speak|chat) (to|with) (a |an |the )?(human|real person|person|agent|operator|human agent|manager)\b/,
  /\bhuman (support|agent|operator|representative|help)\b/,
  /\breal (person|human|agent)\b( please| now|\?|$)/,
  /\b(connect|transfer|escalate) (me )?(to|with) (a |an |the )?(human|agent|manager|support team)/,
  /(صحبت|گفتگو|حرف) (بزنم|کنم|بکنم|می کنم|میکنم|داشته باشم) با (یک |یه |)?(انسان|اپراتور|کارشناس|پشتیبان|کارمند|مدیر)/,
  /با (یک |یه |)?(انسان|اپراتور|کارشناس|پشتیبان واقعی|کارمند|مدیر) (صحبت|گفتگو|حرف)/,
  /(انسان|اپراتور|کارشناس|پشتیبان|مدیر) واقعی/,
  /پشتیبانی انسانی/,
  /می ?خوام (با )?(انسان|اپراتور|کارشناس واقعی|کارمند)/,
];

/** True when the user is explicitly demanding a human — no model needed. */
export function detectHumanRequest(rawMessage: string): boolean {
  const text = normalizeText(rawMessage);
  if (!text) return false;
  return HUMAN_REQUEST_PATTERNS.some((re) => re.test(text));
}

// --- conversation title ------------------------------------------------------
/** First user message → short ticket/subject title (used on escalation). */
export function deriveTitle(rawMessage: string): string {
  const clean = rawMessage.replace(/\s+/g, " ").trim();
  return clean.length > 80 ? `${clean.slice(0, 77)}…` : clean || "Support chat";
}
