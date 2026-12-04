import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";

import { cx } from "../src/lib/cx";
import {
  APP_NAME,
  APP_TAGLINE,
  ROUTES,
  CLASSES,
  STREAMS,
  SUBJECTS_BY_CLASS,
  RESOURCE_TYPES,
  RESOURCE_TYPE_LABELS,
  PLANS,
  LEARNING_MODES,
  PREFERRED_LANGUAGES,
} from "../src/lib/constants";
import {
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODEL,
  MAX_REQUEST_CHARS,
  MAX_MESSAGES,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
  CLASS_LEVEL_MIN,
  CLASS_LEVEL_MAX,
  DEFAULT_GENERATION_CONFIG,
  MINOR_SAFETY_SETTINGS,
  isValidMode,
  isValidLanguage,
  isValidStream,
  isValidClassLevel,
  getInstruction,
  MODE_TO_INSTRUCTION,
  buildSystemPrompt,
} from "../src/lib/gemini/config";

describe("cx", () => {
  it("returns an empty string with no arguments", () => {
    expect(cx()).toBe("");
  });

  it("joins truthy parts with a single space", () => {
    expect(cx("a", "b", "c")).toBe("a b c");
  });

  it("filters out null, undefined, false, and empty strings", () => {
    expect(cx("a", null, "b", undefined, false, "", "c")).toBe("a b c");
  });

  it("handles a single argument", () => {
    expect(cx("only")).toBe("only");
  });

  it("does not collapse whitespace inside individual parts", () => {
    expect(cx(" a ", "b")).toBe(" a  b");
  });
});

describe("constants", () => {
  it("exposes brand identifiers", () => {
    expect(APP_NAME).toBe("StuVity");
    expect(APP_TAGLINE).toBe("Study With Velocity");
  });

  it("exposes all core routes", () => {
    expect(ROUTES.login).toBe("/login");
    expect(ROUTES.register).toBe("/register");
    expect(ROUTES.home).toBe("/home");
    expect(ROUTES.gyani).toBe("/gyani-baba");
    expect(ROUTES.library).toBe("/padhaku-corner");
    expect(ROUTES.pricing).toBe("/pricing");
    expect(ROUTES.admin).toBe("/admin");
  });

  it("covers classes 8 through 12", () => {
    expect(CLASSES).toEqual([8, 9, 10, 11, 12]);
  });

  it("lists the three streams", () => {
    expect(STREAMS).toContain("Science");
    expect(STREAMS).toContain("Commerce");
    expect(STREAMS).toContain("Humanities/Arts");
  });

  it("provides subjects for every stream key", () => {
    expect(Object.keys(SUBJECTS_BY_CLASS).sort()).toEqual([
      "Commerce",
      "Humanities/Arts",
      "Science",
      "core",
    ]);
    expect(SUBJECTS_BY_CLASS.core).toContain("Mathematics");
    expect(SUBJECTS_BY_CLASS.Science).toContain("Physics");
  });

  it("labels every resource type", () => {
    for (const type of RESOURCE_TYPES) {
      expect(RESOURCE_TYPE_LABELS[type]).toBeTruthy();
    }
  });

  it("defines free and pro plans with matching ids", () => {
    const planIds = PLANS.map((p) => p.id);
    expect(planIds).toEqual(["free", "pro"]);
    const pro = PLANS.find((p) => p.id === "pro");
    expect(pro?.monthly).toBe(49);
    expect(pro?.yearly).toBe(599);
  });

  it("provides five learning modes", () => {
    expect(LEARNING_MODES).toHaveLength(5);
    expect(LEARNING_MODES.map((m) => m.value)).toEqual([
      "easy",
      "detailed",
      "exam",
      "revision",
      "practice",
    ]);
  });

  it("includes English and Hindi as preferred languages", () => {
    expect(PREFERRED_LANGUAGES.map((l) => l.value)).toEqual(["en", "hi"]);
  });
});

describe("gemini config constants", () => {
  it("defaults to a real Gemini model id", () => {
    expect(DEFAULT_GEMINI_MODEL).toBe("gemini-2.0-flash");
    expect(GEMINI_MODEL).toBeTruthy();
    expect(typeof GEMINI_MODEL).toBe("string");
  });

  it("exposes request safety limits", () => {
    expect(MAX_REQUEST_CHARS).toBe(6000);
    expect(MAX_MESSAGES).toBe(30);
  });

  it("exposes a one-hour sliding rate-limit window", () => {
    expect(RATE_LIMIT_MAX).toBe(30);
    expect(RATE_LIMIT_WINDOW_MS).toBe(60 * 60 * 1000);
  });

  it("supports classes 8 through 12", () => {
    expect(CLASS_LEVEL_MIN).toBe(8);
    expect(CLASS_LEVEL_MAX).toBe(12);
  });

  it("ships a default generation config", () => {
    expect(DEFAULT_GENERATION_CONFIG.maxOutputTokens).toBe(512);
    expect(DEFAULT_GENERATION_CONFIG.temperature).toBe(0.7);
    expect(DEFAULT_GENERATION_CONFIG.topP).toBe(0.95);
  });

  it("ships minor safety settings for every harm category", () => {
    expect(MINOR_SAFETY_SETTINGS).toHaveLength(4);
    const categories = MINOR_SAFETY_SETTINGS.map((s) => s.category);
    expect(categories).toContain("HARM_CATEGORY_HARASSMENT");
    expect(categories).toContain("HARM_CATEGORY_HATE_SPEECH");
    expect(categories).toContain("HARM_CATEGORY_SEXUALLY_EXPLICIT");
    expect(categories).toContain("HARM_CATEGORY_DANGEROUS_CONTENT");
  });
});

describe("gemini validators", () => {
  describe("isValidMode", () => {
    it("accepts valid modes", () => {
      expect(isValidMode("easy")).toBe(true);
      expect(isValidMode("detailed")).toBe(true);
      expect(isValidMode("practice")).toBe(true);
    });

    it("rejects unknown, non-string, and empty values", () => {
      expect(isValidMode("bogus")).toBe(false);
      expect(isValidMode("")).toBe(false);
      expect(isValidMode(3)).toBe(false);
      expect(isValidMode(null)).toBe(false);
      expect(isValidMode(undefined)).toBe(false);
      expect(isValidMode({})).toBe(false);
    });
  });

  describe("isValidLanguage", () => {
    it("accepts en and hi", () => {
      expect(isValidLanguage("en")).toBe(true);
      expect(isValidLanguage("hi")).toBe(true);
    });

    it("rejects other languages and non-strings", () => {
      expect(isValidLanguage("fr")).toBe(false);
      expect(isValidLanguage("EN")).toBe(false);
      expect(isValidLanguage(1)).toBe(false);
    });
  });

  describe("isValidStream", () => {
    it("accepts streams case-insensitively", () => {
      expect(isValidStream("science")).toBe(true);
      expect(isValidStream("Science")).toBe(true);
      expect(isValidStream("general")).toBe(true);
      expect(isValidStream("all")).toBe(true);
    });

    it("rejects unknown streams", () => {
      expect(isValidStream("engineering")).toBe(false);
      expect(isValidStream("")).toBe(false);
      expect(isValidStream(null)).toBe(false);
    });
  });

  describe("isValidClassLevel", () => {
    it("accepts integer class levels in [8, 12]", () => {
      expect(isValidClassLevel(8)).toBe(true);
      expect(isValidClassLevel(10)).toBe(true);
      expect(isValidClassLevel(12)).toBe(true);
    });

    it("rejects out-of-range, fractional, and non-number values", () => {
      expect(isValidClassLevel(7)).toBe(false);
      expect(isValidClassLevel(13)).toBe(false);
      expect(isValidClassLevel(10.5)).toBe(false);
      expect(isValidClassLevel("10")).toBe(false);
      expect(isValidClassLevel(null)).toBe(false);
      expect(isValidClassLevel(NaN)).toBe(false);
    });
  });
});

describe("getInstruction", () => {
  it("returns the mode-specific instruction for valid modes", () => {
    expect(getInstruction("exam")).toBe(MODE_TO_INSTRUCTION.exam);
    expect(getInstruction("revision")).toBe(MODE_TO_INSTRUCTION.revision);
    expect(getInstruction("practice")).toBe(MODE_TO_INSTRUCTION.practice);
  });

  it("falls back to the easy instruction for unknown/absent modes", () => {
    expect(getInstruction("mystery")).toBe(MODE_TO_INSTRUCTION.easy);
    expect(getInstruction(undefined)).toBe(MODE_TO_INSTRUCTION.easy);
    expect(getInstruction(null)).toBe(MODE_TO_INSTRUCTION.easy);
    expect(getInstruction("")).toBe(MODE_TO_INSTRUCTION.easy);
  });
});

describe("buildSystemPrompt", () => {
  it("includes the tutor identity and formatting guidance", () => {
    const prompt = buildSystemPrompt({});
    expect(prompt).toContain("Gyani Baba");
    expect(prompt).toContain("classes 8-12");
    expect(prompt).toContain("Talk in English.");
    expect(prompt).toContain("Format answers with short sections");
  });

  it("adapts difficulty to a valid class level", () => {
    const prompt = buildSystemPrompt({ classLevel: 10 });
    expect(prompt).toContain("Adapt difficulty to class 10.");
  });

  it("falls back to the general class band for invalid levels", () => {
    const prompt = buildSystemPrompt({ classLevel: 99 });
    expect(prompt).toContain("classes 8-12");
  });

  it("picks the Hindi intro when requested", () => {
    const prompt = buildSystemPrompt({ language: "hi" });
    expect(prompt).toContain("Talk in Hindi");
  });

  it("appends subject and stream when provided", () => {
    const prompt = buildSystemPrompt({ subject: "Physics", stream: "science" });
    expect(prompt).toContain("Subject: Physics.");
    expect(prompt).toContain("Stream: science.");
  });

  it("uses the mode instruction for the requested mode", () => {
    const prompt = buildSystemPrompt({ mode: "exam" });
    expect(prompt).toContain("EXAM mode");
  });
});

// --- Supabase auth utilities (src/lib/supabase/client.ts) ---
describe("isSupabaseConfigured", () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  it("returns false when Supabase env vars are missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    vi.resetModules();
    const { isSupabaseConfigured } = await import("../src/lib/supabase/client");
    expect(isSupabaseConfigured).toBe(false);
  });

  it("returns false when only one Supabase env var is set", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    vi.resetModules();
    const { isSupabaseConfigured } = await import("../src/lib/supabase/client");
    expect(isSupabaseConfigured).toBe(false);
  });

  it("returns true when both Supabase env vars are set", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    vi.resetModules();
    const { isSupabaseConfigured } = await import("../src/lib/supabase/client");
    expect(isSupabaseConfigured).toBe(true);
  });
});

describe("getAuthRedirectUrl", () => {
  beforeEach(() => {
    // Keep the Supabase client unconfigured so importing client.ts never
    // constructs a browser client during these tests.
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
  });

  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("normalizes a path by prepending a leading slash (server branch)", async () => {
    vi.stubGlobal("window", undefined);
    vi.resetModules();
    const { getAuthRedirectUrl } = await import("../src/lib/supabase/client");
    expect(getAuthRedirectUrl("home")).toBe("/home");
    expect(getAuthRedirectUrl("/home")).toBe("/home");
  });

  it("returns just the normalized path when no window and no APP_URL", async () => {
    vi.stubGlobal("window", undefined);
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.resetModules();
    const { getAuthRedirectUrl } = await import("../src/lib/supabase/client");
    expect(getAuthRedirectUrl("/pricing")).toBe("/pricing");
    expect(getAuthRedirectUrl("pricing")).toBe("/pricing");
  });

  it("uses NEXT_PUBLIC_APP_URL and strips a trailing slash (server branch)", async () => {
    vi.stubGlobal("window", undefined);
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.stuvity.com/");
    vi.resetModules();
    const { getAuthRedirectUrl } = await import("../src/lib/supabase/client");
    expect(getAuthRedirectUrl("home")).toBe("https://app.stuvity.com/home");
  });

  it("uses the local origin for localhost (browser branch)", async () => {
    vi.stubGlobal("window", {
      location: { hostname: "localhost", origin: "http://localhost:3000" },
    });
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.stuvity.com");
    vi.resetModules();
    const { getAuthRedirectUrl } = await import("../src/lib/supabase/client");
    expect(getAuthRedirectUrl("/home")).toBe("http://localhost:3000/home");
  });

  it("treats 127.0.0.1 as localhost (browser branch)", async () => {
    vi.stubGlobal("window", {
      location: { hostname: "127.0.0.1", origin: "http://127.0.0.1:3000" },
    });
    vi.resetModules();
    const { getAuthRedirectUrl } = await import("../src/lib/supabase/client");
    expect(getAuthRedirectUrl("/home")).toBe("http://127.0.0.1:3000/home");
  });

  it("prefers NEXT_PUBLIC_APP_URL over origin for deployed hostnames", async () => {
    vi.stubGlobal("window", {
      location: { hostname: "app.stuvity.com", origin: "https://app.stuvity.com" },
    });
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://cdn.stuvity.com");
    vi.resetModules();
    const { getAuthRedirectUrl } = await import("../src/lib/supabase/client");
    expect(getAuthRedirectUrl("/pricing")).toBe("https://cdn.stuvity.com/pricing");
  });

  it("falls back to the window origin when APP_URL is absent", async () => {
    vi.stubGlobal("window", {
      location: { hostname: "app.stuvity.com", origin: "https://app.stuvity.com" },
    });
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.resetModules();
    const { getAuthRedirectUrl } = await import("../src/lib/supabase/client");
    expect(getAuthRedirectUrl("/home")).toBe("https://app.stuvity.com/home");
  });
});
