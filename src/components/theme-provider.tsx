"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type ThemeId = "oat" | "forest" | "sand";

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  tagline: string;
  isDark: boolean;
  swatches: [string, string, string];
}

export const THEME_OPTIONS: readonly ThemeMeta[] = [
  {
    id: "oat",
    label: "Sage Oat",
    tagline: "Calm cream, deep green & gold",
    isDark: false,
    swatches: ["#EDF1EC", "#176B52", "#C99730"],
  },
  {
    id: "forest",
    label: "Forest Night",
    tagline: "Deep botanical dark & sage",
    isDark: true,
    swatches: ["#0d1712", "#2ea882", "#DCAD55"],
  },
  {
    id: "sand",
    label: "Warm Linen",
    tagline: "Warm paper, moss & amber",
    isDark: false,
    swatches: ["#F5F1E8", "#1E7A5F", "#B88424"],
  },
] as const;

const KEY = "stuvity_theme_v2";
const THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((t) => t.id));

function normalizeStoredTheme(raw: string | null): ThemeId | null {
  if (!raw) return null;
  if (raw === "dark" || raw === "midnight" || raw === "emerald") return "forest";
  if (raw === "light" || raw === "daylight") return "oat";
  if (raw === "sunset") return "sand";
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
  theme: "oat",
  isDark: false,
  setTheme: () => {},
  toggle: () => {},
  cycleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    if (typeof window === "undefined") return "oat";
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {}
    return normalizeStoredTheme(stored) ?? "oat";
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
      return dark ? "oat" : "forest";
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
