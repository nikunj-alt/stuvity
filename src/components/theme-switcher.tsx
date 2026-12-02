"use client";

import { useState } from "react";
import { THEME_OPTIONS, useTheme, type ThemeId } from "./theme-provider";
import { Icon } from "./icons";
import { cx } from "@/lib/cx";

/**
 * Compact theme selector button + floating palette popover for nav/headers.
 */
export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, isDark, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const current = THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Switch theme"
        aria-expanded={open}
        className={cx(
          "flex cursor-pointer items-center gap-2 rounded-[var(--radius-btn)] border border-line bg-surface/80 backdrop-blur-md text-inksoft transition-all duration-200 hover:border-brand/40 hover:text-ink",
          compact ? "h-11 w-11 justify-center" : "min-h-[44px] w-full px-3 py-2 text-xs font-semibold"
        )}
      >
        <span
          className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white/30"
          style={{
            background: `linear-gradient(135deg, ${current.swatches[1]}, ${current.swatches[2]})`,
          }}
        />
        {!compact && (
          <>
            <span className="truncate">{current.label}</span>
            <Icon
              name={isDark ? "moon" : "sun"}
              size={14}
              className="ml-auto shrink-0 opacity-75"
            />
          </>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div
            className={cx(
              "sv-pop absolute z-50 w-60 rounded-2xl border border-line bg-surface/95 p-2 shadow-clay-lg backdrop-blur-xl",
              compact ? "right-0 top-12" : "bottom-12 left-0"
            )}
          >
            <p className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-inksoft">
              Studio Theme
            </p>
            <div className="space-y-1">
              {THEME_OPTIONS.map((opt) => {
                const active = opt.id === theme;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTheme(opt.id as ThemeId);
                      setOpen(false);
                    }}
                    className={cx(
                      "flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-all",
                      active
                        ? "bg-brand-faint text-brand ring-1 ring-brand/30"
                        : "text-ink hover:bg-surface2"
                    )}
                  >
                    <span className="flex -space-x-1">
                      {opt.swatches.map((color, idx) => (
                        <span
                          key={idx}
                          className="h-4 w-4 rounded-full border border-white/40 shadow-xs"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">{opt.label}</p>
                      <p className="truncate text-[10px] text-inksoft">
                        {opt.tagline}
                      </p>
                    </div>
                    {active && <Icon name="check" size={14} className="text-brand" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
