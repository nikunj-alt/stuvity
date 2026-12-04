"use client";

import { useRef, useState } from "react";
import { THEME_OPTIONS, useTheme, type ThemeId } from "./theme-provider";
import { FocusTrap } from "./focus-trap";
import { Icon } from "./icons";
import { cx } from "@/lib/cx";

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, isDark, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const current = THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Switch theme"
        aria-expanded={open}
        className={cx(
          "flex cursor-pointer items-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-white/65 dark:bg-white/10 text-ink transition-all hover:bg-white dark:hover:bg-white/15",
          compact ? "h-9 w-9 sm:h-10 sm:w-10 justify-center" : "h-10 w-full px-3.5 text-xs font-medium"
        )}
      >
        <Icon name={isDark ? "moon" : "sun"} size={15} className="text-tea-ink shrink-0" />
        {!compact && (
          <>
            <span className="truncate">{current.label}</span>
            <span
              className="ml-auto h-3 w-3 shrink-0 rounded-full border border-black/15"
              style={{ backgroundColor: current.swatches[1] }}
            />
          </>
        )}
      </button>

      {open && (
        <FocusTrap active={open} restoreFocusRef={triggerRef}>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            role="menu"
            aria-label="Studio Palette"
            className={cx(
              "sv-pop glass-strong absolute z-50 w-60 rounded-2xl p-2 shadow-natural",
              compact ? "right-0 top-12" : "bottom-12 left-0"
            )}
          >
            <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-tea-ink">
              Studio Palette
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
                      "flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                      active
                        ? "bg-leaf-deep/12 text-leaf-deep dark:text-sprout"
                        : "text-ink hover:bg-black/5 dark:hover:bg-white/5"
                    )}
                  >
                    <span className="flex -space-x-1">
                      {opt.swatches.map((color, idx) => (
                        <span
                          key={idx}
                          className="h-4 w-4 rounded-full border border-white/60 shadow-xs"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{opt.label}</p>
                      <p className="truncate text-[10px] text-inksoft">{opt.tagline}</p>
                    </div>
                    {active && <Icon name="check" size={14} className="text-leaf-deep" />}
                  </button>
                );
              })}
            </div>
          </div>
        </FocusTrap>
      )}
    </div>
  );
}
