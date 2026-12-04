// PII redaction for minors' chat (server-side). Before any chat message is
// forwarded to Gemini, it is passed through `sanitizeChatContent` so that
// direct identifiers are stripped. This supports the product's privacy promise
// (minors' raw chat is NOT forwarded verbatim to Gemini) and the India DPDP
// requirement that children's data not be processed without safeguards.
//
// This module is plain, dependency-free TypeScript. It is imported by the
// Gyani API route (and can be reused anywhere a message is about to leave the
// server). It does not depend on Next, Supabase, or any runtime library.

// ---------------------------------------------------------------------------
// Replacement tokens
// ---------------------------------------------------------------------------
// We replace identifiers with stable, human-readable placeholders rather than
// blanking them out. This keeps the rest of the sentence grammatical and makes
// it obvious to a reader that redaction occurred. Each token is unique per
// category so downstream logging can still reason about what was stripped.

const EMAIL_TOKEN = "[EMAIL_REDACTED]";
const PHONE_TOKEN = "[PHONE_REDACTED]";
const ADDRESS_TOKEN = "[ADDRESS_REDACTED]";
const NAME_TOKEN = "[NAME_REDACTED]";

// ---------------------------------------------------------------------------
// Detection patterns
// ---------------------------------------------------------------------------

// Email addresses: standard practical pattern. We anchor it to word
// boundaries so we do not mangle URLs or identifiers that merely contain a
// dot or an "@". Because emails are unambiguous, this is the safest match.
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Phone numbers (Indian-focused, but tolerant of country codes).
//   1. A bare 10-digit number starting with 6-9 (Indian mobile prefix).
//   2. Optional "+91" / "91" / "0" international/trunk prefix.
//   3. Common separators (space, hyphen, dot) between groups.
// `\b` on both sides keeps us from matching digits that are part of a longer
// number or a random 10-digit sequence inside a serial code.
const PHONE_RE =
  /(?<![\d])(?:\+?91[\s.-]?0?|\+?[1-9]\d{0,2}[\s.-]?)?(?:[6-9]\d{9}|[6-9]\d{4}[\s.-]?\d{5}|\d{3}[\s.-]?\d{3}[\s.-]?\d{4})(?![\d])/g;

// Indian pincode: 6 consecutive digits. Independent of address phrasing, this
// is a strong geographic identifier on its own.
const PINCODE_RE = /\b\d{6}\b/g;

// Address markers: words/phrases that almost always introduce a physical
// address. When one of these appears, we redact a generous window around it
// (the marker plus following words up to a natural boundary). This catches
// "House No. 42, Street 9, Green Park" without needing a full grammar for
// every address shape.
const ADDRESS_MARKERS = [
  /\b(?:h\.?\s*(?:no\.?|number)\b|house\s*(?:no\.?|number)\b|flat\s*(?:no\.?|number)\b|door\s*(?:no\.?|number)\b)/i,
  /\b(?:street|main\s*road|road|rd\.?|lane|colony|nagar|enclave|apt\.?|apartment|sector|block|plot|village|gram|mohalla|basti|tower|flat|villa|bungalow)\b/i,
  // PIN codes on their own are handled by PINCODE_RE; this marker is for the
  // prose case like "pincode 110001".
  /\b(?:pincode|pin\s*code|p\.?\s*o\.?\s*box)\b/i,
];

// Long sequences of personal names. A run of several consecutive words that
// each start with a capital letter and are not sentence-initial is a strong
// signal of a person's full name ("Aarav Sharma", "Priya K. Verma").
// We require at least 3 consecutive capitalized words to reduce false
// positives on ordinary capitalized nouns ("The River Ganga" still redacts,
// which is acceptable and safe), and we never break on common stop-words so a
// name like "Sita, a student" is preserved.
const NAME_RUN_MIN = 3;
const NAME_STOPWORDS = new Set([
  "a","an","the","and","or","but","of","in","on","at","to","for","with",
  "by","from","is","are","was","were","has","have","had","this","that",
  "these","those","it","as","if","then","than","so","not","no","my","your",
  "his","her","its","our","their","i","you","we","he","she","they","me",
  "us","them","will","would","can","could","should","shall","may","might",
  "do","does","did","be","been","being","please","also","just","very",
  "about","after","before","because","how","what","when","where","which",
  "who","whom","whose","why","class","subject","chapter","example","question",
]);

/**
 * True if `word` looks like a proper noun token (Capitalized) and is not a
 * grammar stop-word. Used to segment contiguous name runs.
 */
function isNameToken(word: string): boolean {
  // A name token is a Capitalized word ("Priya", "Verma") or a single initial
  // possibly followed by a period ("K.", "A"). Single letters are excluded via
  // the stop-word set ("I", "A" are common connectors).
  if (!/^[A-Z](?:[a-z]+)?\.?$/.test(word)) return false;
  return !NAME_STOPWORDS.has(word.toLowerCase());
}

// ---------------------------------------------------------------------------
// Redaction helpers
// ---------------------------------------------------------------------------

/**
 * Redact email addresses. Because emails are unambiguous, we replace every
 * match and move on.
 */
function redactEmails(text: string): string {
  return text.replace(EMAIL_RE, EMAIL_TOKEN);
}

/**
 * Redact phone numbers (Indian mobile numbers with optional prefixes).
 */
function redactPhones(text: string): string {
  return text.replace(PHONE_RE, PHONE_TOKEN);
}

/**
 * Redact pincodes. Applied after phone redaction because the 6-digit pattern
 * could otherwise overlap a matching phone fragment (phones are handled first
 * and replaced, so the remaining 6-digit runs are pincodes).
 */
function redactPincodes(text: string): string {
  return text.replace(PINCODE_RE, ADDRESS_TOKEN);
}

/**
 * Redact address phrases. When an address marker is found, we consume the
 * marker plus a bounded window of following words (tokens, commas, dots, and
 * spaces) so the whole street/house location collapses into a single token.
 * The window is bounded to keep us from swallowing an entire following
 * sentence.
 */
const MAX_ADDRESS_WORDS = 8;

function redactAddresses(text: string): string {
  let out = text;
  for (const marker of ADDRESS_MARKERS) {
    const combo = new RegExp(
      `${marker.source}(?:[\\s.,]+[A-Za-z0-9]+){0,${MAX_ADDRESS_WORDS}}`,
      "gi"
    );
    out = out.replace(combo, ADDRESS_TOKEN);
  }
  return out;
}

/**
 * Redact long runs of capitalized words (likely personal names). We turn a
 * contiguous run of >= NAME_RUN_MIN capitalized non-stopword tokens into a
 * single name token, preserving the surrounding text.
 */
function redactNameRuns(text: string): string {
  const words = text.split(/(\s+)/); // keep spacing tokens
  let i = 0;
  const parts: string[] = [];
  while (i < words.length) {
    // Scan a contiguous run of name tokens.
    let j = i;
    while (j < words.length) {
      const w = words[j];
      // Skip spaces and punctuation inside the scan region.
      if (/^\s*$/.test(w) || /^[,.''-]+$/.test(w)) {
        j += 1;
        continue;
      }
      if (isNameToken(w)) {
        // advance past the word and any following space
        j += 1;
        while (j < words.length && /^\s*$/.test(words[j])) j += 1;
        continue;
      }
      break;
    }
    const runWords = words.slice(i, j).filter((w) => !/^\s*$/.test(w) && !/^[,.''-]+$/.test(w));
    if (runWords.length >= NAME_RUN_MIN) {
      // Preserve a single separating space before the token when the run did
      // not begin at the start of the text (the leading space was absorbed
      // into the scan region above).
      const prevEndsWithSpace = /\s$/.test(parts[parts.length - 1] ?? "");
      parts.push((prevEndsWithSpace ? "" : " ") + NAME_TOKEN + " ");
      // Advance i to the end of the run, skipping interleaved spaces.
      while (i < j) i += 1;
      // If the run was followed by punctuation that belonged to it, swallow it.
      while (i < words.length && /^[,.''-]+$/.test(words[i])) i += 1;
      continue;
    }
    parts.push(words[i]);
    i += 1;
  }
  return parts.join("").replace(/\s{2,}/g, " ").trim();
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * isProbablyPii
 * Quick heuristic guard. Returns true when the text contains any of the most
 * unambiguous PII signals (an email, a phone number, a pincode, or an address
 * marker). It is intentionally conservative — it does not flag ordinary prose,
 * capitalized topics, or classroom content.
 */
export function isProbablyPii(text: string): boolean {
  if (typeof text !== "string" || text.length === 0) return false;
  if (EMAIL_RE.test(text)) return true;
  if (PHONE_RE.test(text)) return true;
  if (PINCODE_RE.test(text)) return true;
  for (const marker of ADDRESS_MARKERS) {
    if (marker.test(text)) return true;
  }
  return false;
}

/**
 * sanitizeChatContent
 * Redact direct identifiers from a minor's chat message before it is sent to
 * Gemini. Steps, in order:
 *   1. Emails.
 *   2. Phone numbers (handled before pincodes to avoid overlapping matches).
 *   3. Address phrases (marker + following words; also consumes a pincode
 *      inside the phrase, e.g. "New Delhi 110016").
 *   4. Remaining standalone pincodes (6-digit runs not already consumed).
 *   5. Long runs of capitalized words (likely personal names).
 * The function is pure and dependency-free; it never mutates the input.
 */
export function sanitizeChatContent(text: string): string {
  if (typeof text !== "string" || text.length === 0) return text;
  let out = text;
  out = redactEmails(out);
  out = redactPhones(out);
  out = redactAddresses(out);
  out = redactPincodes(out);
  out = redactNameRuns(out);
  return out;
}
