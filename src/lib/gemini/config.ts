// Gemini configuration (server-side). All secrets come from env vars.

export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const GEMINI_BASE_URL = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";

// Request safety limits
export const MAX_REQUEST_CHARS = 6000;
export const MAX_MESSAGES = 30;

// Rate limiting (per user, sliding window)
export const RATE_LIMIT_MAX = 30;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
