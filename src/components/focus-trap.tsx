"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";

/**
 * Selector for elements that can receive keyboard focus. Matches native focusable
 * elements and any explicit positive tabindex (roving tabindex items excluded by
 * convention, since arrow-key navigation owns them).
 */
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

interface FocusTrapProps {
  children: ReactNode;
  /**
   * Element that receives focus when the trap activates. Defaults to the first
   * focusable descendant (or the container itself if none exist).
   */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /**
   * Element that receives focus when the trap deactivates. Defaults to whatever
   * was focused immediately before the trap opened.
   */
  restoreFocusRef?: RefObject<HTMLElement | null>;
  /** Set to false to disable both focus-moving and Tab trapping (default true). */
  active?: boolean;
}

/**
 * Keyboard-a11y wrapper for overlays (dialogs, menus, dropdowns).
 *
 * - On activation, moves focus into the overlay (initialFocusRef or first
 *   focusable descendant).
 * - While active, traps Tab / Shift+Tab inside the overlay.
 * - On deactivation, returns focus to the restoreFocusRef (or the element that
 *   was focused before the overlay opened).
 */
export function FocusTrap({
  children,
  initialFocusRef,
  restoreFocusRef,
  active = true,
}: FocusTrapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const container = containerRef.current;
    if (!container) return;

    // Capture the restore target now; reading restoreFocusRef.current later (in the
    // cleanup) may observe a changed ref value after the effect has run.
    const restoreTo = restoreFocusRef?.current ?? null;

    // Remember where focus was before the overlay took over so we can return to it.
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;

    const getFocusable = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.getClientRects().length > 0,
      );

    // Move focus into the overlay.
    const focusable = getFocusable();
    const target = initialFocusRef?.current ?? focusable[0] ?? container;
    target.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;

      const current = document.activeElement as HTMLElement | null;

      // If focus has leaked outside the container, pull it back on the first Tab.
      if (!container.contains(current)) {
        e.preventDefault();
        (e.shiftKey ? focusable[focusable.length - 1] : focusable[0])?.focus();
        return;
      }

      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (current === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (current === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      const target = restoreTo ?? previouslyFocusedRef.current;
      if (target && target.isConnected) {
        target.focus();
      }
    };
  }, [active, initialFocusRef, restoreFocusRef]);

  return <div ref={containerRef}>{children}</div>;
}
