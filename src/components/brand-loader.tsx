"use client";

import Image from "next/image";
import { PageBackdrop } from "./page-backdrop";

/**
 * Custom full-screen branded loading state with counter-rotating orbital rings.
 */
export function BrandLoader({
  label = "Preparing your study studio…",
  backdropSrc,
}: {
  label?: string;
  backdropSrc?: string;
}) {
  return (
    <div className="relative grid min-h-screen place-items-center px-4">
      <PageBackdrop forcedSrc={backdropSrc} />
      <div className="sv-pop glass-strong flex flex-col items-center gap-5 rounded-3xl px-10 py-9 shadow-natural">
        <div className="relative grid h-24 w-24 place-items-center">
          <svg
            viewBox="0 0 100 100"
            className="sv-orbit-cw pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="72 190"
              strokeLinecap="round"
              className="text-leaf-deep"
            />
          </svg>
          <svg
            viewBox="0 0 100 100"
            className="sv-orbit-ccw pointer-events-none absolute inset-1.5 h-[calc(100%-0.75rem)] w-[calc(100%-0.75rem)]"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeDasharray="46 180"
              strokeLinecap="round"
              className="text-tea-ink"
            />
          </svg>
          <div className="relative aspect-square h-16 w-16 overflow-hidden rounded-2xl border border-white/65 dark:border-white/25 bg-white/90 shadow-[0_10px_28px_-6px_rgba(23,107,82,0.35),inset_0_1px_2px_rgba(255,255,255,0.9)]">
            <Image
              src="/logo.png"
              alt="StuVity Logo"
              fill
              sizes="72px"
              priority
              className="object-cover object-center"
            />
          </div>
        </div>

        <div className="text-center">
          <p className="font-display text-lg font-semibold text-ink">StuVity</p>
          <p className="mt-1 text-xs font-medium text-moss">{label}</p>
        </div>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="sv-typing-dot h-1.5 w-1.5 rounded-full bg-leaf-deep" />
          <span className="sv-typing-dot h-1.5 w-1.5 rounded-full bg-tea [animation-delay:0.2s]" />
          <span className="sv-typing-dot h-1.5 w-1.5 rounded-full bg-leaf-deep [animation-delay:0.4s]" />
        </div>
      </div>
    </div>
  );
}
