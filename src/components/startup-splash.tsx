"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const SESSION_KEY = "stuvity_intro_played_v1";

/**
 * Grand opening startup curtain — plays once per browser tab session
 * when StuVity is opened, then lifts smoothly to reveal the workspace.
 */
export function StartupSplash() {
  const [phase, setPhase] = useState<"checking" | "show" | "exiting" | "done">("checking");

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    let alreadyPlayed = false;
    try {
      alreadyPlayed = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {}

    if (reduced || alreadyPlayed) {
      const t = setTimeout(() => setPhase("done"), 0);
      return () => clearTimeout(t);
    }

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {}

    const showTimer = setTimeout(() => setPhase("show"), 0);
    const exitTimer = setTimeout(() => setPhase("exiting"), 1650);
    const doneTimer = setTimeout(() => setPhase("done"), 2350);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  const isExiting = phase === "exiting";

  return (
    <div
      role="status"
      aria-label="Opening StuVity"
      className={
        "fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[var(--sv-night-bg)] text-[var(--sv-night-ink)] transition-all duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] " +
        (isExiting
          ? "-translate-y-full rounded-b-[2.5rem] opacity-95 pointer-events-none"
          : "translate-y-0 opacity-100")
      }
    >
      {/* Ambient emerald + brushed gold radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(23,107,82,0.42) 0%, rgba(16,29,23,0.92) 55%, #0a140f 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[34rem] w-[34rem] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(201,151,48,0.45) 0%, transparent 65%)",
        }}
      />

      {/* Center Choreographed Emblem & Reveal */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        {/* Orbital Rings + 3D Square Squircle Emblem */}
        <div className="relative grid h-40 w-40 place-items-center sm:h-44 sm:w-44">
          {/* Outer dashed gold compass ring */}
          <svg
            viewBox="0 0 160 160"
            className="sv-orbit-cw pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx="80"
              cy="80"
              r="74"
              fill="none"
              stroke="rgba(201,151,48,0.35)"
              strokeWidth="1"
              strokeDasharray="4 8"
            />
          </svg>

          {/* Precision SVG draw-in rounded-square progress frame */}
          <svg
            viewBox="0 0 120 120"
            className="pointer-events-none absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)]"
            aria-hidden="true"
          >
            <rect
              x="6"
              y="6"
              width="108"
              height="108"
              rx="28"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="2"
            />
            <rect
              x="6"
              y="6"
              width="108"
              height="108"
              rx="28"
              pathLength={340}
              fill="none"
              stroke="url(#splashGold)"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="sv-ring-draw"
            />
            <defs>
              <linearGradient id="splashGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#36BE94" />
                <stop offset="55%" stopColor="#DCAD55" />
                <stop offset="100%" stopColor="#176B52" />
              </linearGradient>
            </defs>
          </svg>

          {/* 3D Square Glass + Clay Emblem */}
          <div className="sv-pop relative aspect-square h-28 w-28 overflow-hidden rounded-3xl border border-white/55 bg-white/95 shadow-[0_18px_50px_rgba(23,107,82,0.6),inset_0_2px_4px_rgba(255,255,255,0.9)] sm:h-32 sm:w-32">
            <Image
              src="/logo.png"
              alt="StuVity"
              fill
              sizes="140px"
              priority
              className="object-cover object-center"
            />
          </div>
        </div>

        {/* Eyebrow */}
        <div className="mt-7 flex items-center gap-3">
          <span className="sv-line-grow h-px w-10 bg-[var(--sv-night-gold)]/70 sm:w-14" />
          <div className="overflow-hidden">
            <p className="sv-text-rise text-[10px] font-semibold uppercase tracking-[0.34em] text-[var(--sv-night-gold)] sm:text-xs">
              Study With Velocity
            </p>
          </div>
          <span className="sv-line-grow h-px w-10 bg-[var(--sv-night-gold)]/70 sm:w-14" />
        </div>

        {/* Masked Display Typography */}
        <div className="mt-3 overflow-hidden">
          <h1 className="sv-text-rise font-display text-5xl font-bold tracking-tight text-white [animation-delay:120ms] sm:text-6xl">
            Stu<span className="font-serif italic font-normal text-[var(--sv-night-gold)]">Vity</span>
          </h1>
        </div>

        <div className="mt-2 overflow-hidden">
          <p className="sv-text-rise text-xs text-[var(--sv-night-muted)] [animation-delay:260ms] sm:text-sm">
            AI Study Studio &bull; Classes 8–12
          </p>
        </div>

        {/* Horizon Progress Bar */}
        <div className="mt-7 w-52 overflow-hidden rounded-full bg-white/10 p-0.5 sm:w-64">
          <div className="sv-progress-fill h-1 w-full rounded-full bg-gradient-to-r from-[#2EA882] via-[var(--sv-night-gold)] to-[#36BE94]" />
        </div>
      </div>

      {/* Non-intrusive skip */}
      <button
        type="button"
        onClick={() => setPhase("exiting")}
        className="absolute bottom-7 right-7 cursor-pointer rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-medium text-[var(--sv-night-muted)] backdrop-blur-md transition-colors hover:border-[var(--sv-night-gold)]/50 hover:text-white"
      >
        Skip intro →
      </button>
    </div>
  );
}
