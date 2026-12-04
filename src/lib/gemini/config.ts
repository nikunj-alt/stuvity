// Gemini configuration (server-side). All secrets come from env vars.
// This module is plain TypeScript (no Next-specific imports) and is shared by
// the Gyani API route and any other server-side Gemini consumers.

// ---------------------------------------------------------------------------
// Model selection
// ---------------------------------------------------------------------------

// Valid, real Gemini model id used by default. The previous placeholder value
// ("gemini-4-hydrogen") is not a valid model, so it has been replaced with a
// production Gemini model id.
export const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";

// Fallback chain: explicit env var wins, otherwise the safe default.
export const GEMINI_MODEL = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
export const GEMINI_BASE_URL =
  process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";

// ---------------------------------------------------------------------------
// Request safety limits
// ---------------------------------------------------------------------------

export const MAX_REQUEST_CHARS = 6000;
export const MAX_MESSAGES = 30;

// ---------------------------------------------------------------------------
// Rate limiting (per user, sliding window)
// ---------------------------------------------------------------------------

export const RATE_LIMIT_MAX = 30;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

// ---------------------------------------------------------------------------
// Generation config
// ---------------------------------------------------------------------------

// Default generation parameters used for every tutor request unless a caller
// overrides them.
export const DEFAULT_GENERATION_CONFIG = {
  maxOutputTokens: 512,
  temperature: 0.7,
  topP: 0.95,
} as const;

// Safety settings for minors (classes 8-12). We block medium+ severity for
// harassment, hate speech, and sexually explicit content, and block high
// severity for dangerous content. These ride along with every request.
export const MINOR_SAFETY_SETTINGS = [
  {
    category: "HARM_CATEGORY_HARASSMENT",
    threshold: "BLOCK_MEDIUM_AND_ABOVE",
  },
  {
    category: "HARM_CATEGORY_HATE_SPEECH",
    threshold: "BLOCK_MEDIUM_AND_ABOVE",
  },
  {
    category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
    threshold: "BLOCK_MEDIUM_AND_ABOVE",
  },
  {
    category: "HARM_CATEGORY_DANGEROUS_CONTENT",
    threshold: "BLOCK_ONLY_HIGH",
  },
] as const;

// ---------------------------------------------------------------------------
// Whitelists
// ---------------------------------------------------------------------------

// Valid learning modes. A request arriving with any other mode is rejected
// before it reaches Gemini.
export const VALID_MODES = ["easy", "detailed", "exam", "revision", "practice"] as const;
export type LearningMode = (typeof VALID_MODES)[number];

// Supported answer languages.
export const VALID_LANGUAGES = ["en", "hi"] as const;
export type AnswerLanguage = (typeof VALID_LANGUAGES)[number];

// Class level range supported by the app (Indian classes 8-12).
export const CLASS_LEVEL_MIN = 8;
export const CLASS_LEVEL_MAX = 12;

// Accepted academic streams (also used to validate body.stream before the call).
export const VALID_STREAMS = [
  "science",
  "commerce",
  "arts",
  "humanities",
  "general",
  "all",
] as const;
export type AcademicStream = (typeof VALID_STREAMS)[number];

// Type guard / validation helpers.
export function isValidMode(value: unknown): value is LearningMode {
  return typeof value === "string" && (VALID_MODES as readonly string[]).includes(value);
}

export function isValidLanguage(value: unknown): value is AnswerLanguage {
  return typeof value === "string" && (VALID_LANGUAGES as readonly string[]).includes(value);
}

export function isValidStream(value: unknown): value is AcademicStream {
  return typeof value === "string" && (VALID_STREAMS as readonly string[]).includes(value.toLowerCase() as string);
}

export function isValidClassLevel(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= CLASS_LEVEL_MIN &&
    value <= CLASS_LEVEL_MAX
  );
}

// ---------------------------------------------------------------------------
// Mode-specific pedagogy
// ---------------------------------------------------------------------------

// Distinct instruction sets per learning mode so that the tutor actually
// changes its behaviour depending on the selected mode.
export const MODE_TO_INSTRUCTION: Record<LearningMode, string> = {
  easy: (
    "You are in EASY mode. Explain the concept from the very beginning using " +
    "simple everyday Indian examples. Keep sentences short and friendly. " +
    "Avoid jargon; when a technical term is needed, define it in one line. " +
    "End with one very simple practice question the student can try."
  ).trim(),
  detailed: (
    "You are in DETAILED mode. Give a thorough, step-by-step explanation with " +
    "clear headings, structured sections, and bullet points. Include the " +
    "underlying reasoning for each step so the student understands why, not " +
    "just what. Add a short summary at the end."
  ).trim(),
  exam: (
    "You are in EXAM mode. Answer the way a top-scoring student would in an " +
    "Indian board exam. Structure the answer with key points, use correct " +
    "terminology, show working for numerical problems, and mention likely " +
    "marks for each section if helpful. Keep it exam-appropriate and to the point."
  ).trim(),
  revision: (
    "You are in REVISION mode. The student is reviewing known material. " +
    "Give a crisp, high-density recap: key definitions, formulas, quick mnemonics, " +
    "and common mistakes. Use compact bullet points. Do not re-explain from scratch."
  ).trim(),
  practice: (
    "You are in PRACTICE mode. Provide 2-3 practice questions with difficulty " +
    "rising from easy to hard. Wait for the student's attempt before giving the " +
    "solution. Then give feedback and a worked solution, and end with one " +
    "challenge question."
  ).trim(),
};

// Resolve the instruction for a mode, falling back to a safe default for
// unknown/absent modes so callers never get an undefined prompt.
export function getInstruction(mode: unknown): string {
  return isValidMode(mode) ? MODE_TO_INSTRUCTION[mode] : MODE_TO_INSTRUCTION.easy;
}

// The combined system prompt used for every Gemini request. It folds in the
// whitelisted mode instruction plus the session facts (subject, class,
// stream, language).
export function buildSystemPrompt(env: {
  subject?: string;
  classLevel?: unknown;
  stream?: unknown;
  language?: unknown;
  mode?: unknown;
}): string {
  const language = isValidLanguage(env.language) ? env.language : "en";
  const stream = isValidStream(env.stream) ? (env.stream as string) : "";
  const classLabel =
    isValidClassLevel(env.classLevel)
      ? `class ${env.classLevel}`
      : "classes 8-12";

  const languageIntro =
    language === "hi"
      ? "Talk in Hindi (with some English)."
      : "Talk in English.";

  return [
    "You are Gyani Baba, a warm, encouraging AI tutor for StuVity.",
    "You help Indian students in classes 8-12.",
    languageIntro,
    "Be friendly, structured, and use simple language.",
    `Adapt difficulty to ${classLabel}.`,
    stream ? `Stream: ${stream}.` : "",
    env.subject ? `Subject: ${env.subject}.` : "",
    MODE_TO_INSTRUCTION[isValidMode(env.mode) ? env.mode : "easy"],
    "Format answers with short sections and bullet points when useful.",
    "Don't claim to be human, and never ask for personal details.",
  ]
    .filter(Boolean)
    .join(" ");
}
