"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type ThemeId = "midnight" | "daylight" | "emerald" | "sunset";

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  tagline: string;
  isDark: boolean;
  swatches: [string, string, string];
}

export const THEME_OPTIONS: readonly ThemeMeta[] = [
  {
    id: "midnight",
    label: "Cosmic Violet",
    tagline: "Obsidian & neon violet",
    isDark: true,
    swatches: ["#0b0a17", "#8b5cf6", "#34d399"],
  },
  {
    id: "daylight",
    label: "Aurora Day",
    tagline: "Crisp glass & indigo",
    isDark: false,
    swatches: ["#f5f4fb", "#5b3df5", "#10b981"],
  },
  {
    id: "emerald",
    label: "Cyber Jade",
    tagline: "Deep slate & cyan-mint",
    isDark: true,
    swatches: ["#061312", "#10b981", "#22d3ee"],
  },
  {
    id: "sunset",
    label: "Warm Dusk",
    tagline: "Cream, coral & plum",
    isDark: false,
    swatches: ["#fdf6f0", "#7c3aed", "#f97316"],
  },
] as const;

const KEY = "stuvity_theme";
const THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((t) => t.id));

function normalizeStoredTheme(raw: string | null): ThemeId | null {
  if (!raw) return null;
  if (raw === "dark") return "midnight";
  if (raw === "light") return "daylight";
  return THEME_IDS.has(raw as ThemeId) ? (raw as ThemeId) : null;
}

interface ThemeContextValue {
  theme: ThemeId;
  isDark: boolean;
  setTheme: (id: ThemeId) => void;
  toggle: () => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "midnight",
  isDark: true,
  setTheme: () => {},
  toggle: () => {},
  cycleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    if (typeof window === "undefined") return "midnight";
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {}
    const parsed = normalizeStoredTheme(stored);
    if (parsed) return parsed;
    const prefersLight =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: light)").matches;
    return prefersLight ? "daylight" : "midnight";
  });

  const currentMeta =
    THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    if (currentMeta.isDark) root.classList.add("dark");
    else root.classList.remove("dark");
    try {
      localStorage.setItem(KEY, theme);
    } catch {}
  }, [theme, currentMeta.isDark]);

  const setTheme = useCallback((id: ThemeId) => {
    setThemeState(id);
  }, []);

  const toggle = useCallback(() => {
    setThemeState((t) => {
      const dark = THEME_OPTIONS.find((x) => x.id === t)?.isDark ?? false;
      return dark ? "daylight" : "midnight";
    });
  }, []);

  const cycleTheme = useCallback(() => {
    setThemeState((t) => {
      const idx = THEME_OPTIONS.findIndex((x) => x.id === t);
      return THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length].id;
    });
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: currentMeta.isDark,
        setTheme,
        toggle,
        cycleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
