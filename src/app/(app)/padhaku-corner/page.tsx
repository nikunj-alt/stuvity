"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Button, Card } from "@/components/ui";
import {
  ROUTES,
  STUVITY_BOOKS_HANDLE,
  STUVITY_BOOKS_URL,
} from "@/lib/constants";

export default function PadhakuCornerPage() {
  const [status, setStatus] = useState<"launching" | "opened" | "cancelled">("launching");

  useEffect(() => {
    if (status !== "launching") return;

    // Never auto-navigate for users who prefer reduced motion.
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    // Give the user a clear chance to opt out before redirecting.
    const timer = window.setTimeout(() => {
      setStatus("opened");
      window.location.assign(STUVITY_BOOKS_URL);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [status]);

  return (
    <div className="mx-auto flex min-h-[68dvh] max-w-xl items-center justify-center py-6">
      <Card
        glass
        className="sv-pop relative w-full overflow-hidden rounded-3xl p-7 text-center shadow-natural sm:p-10"
      >
        {/* Subtle botanical glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-leaf-deep/20 blur-3xl"
        />

        {/* Animated Orbital + 3D Logo & Telegram Plane Bridge */}
        <div className="relative mx-auto flex h-32 w-56 items-center justify-center">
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
                strokeWidth="1.75"
                strokeDasharray="60 180"
                strokeLinecap="round"
                className="text-leaf-deep/65"
              />
            </svg>
            <div className="relative aspect-square h-16 w-16 overflow-hidden rounded-2xl border border-white/65 bg-white/90 shadow-soft">
              <Image
                src="/logo.png"
                alt="StuVity Logo"
                fill
                sizes="64px"
                className="object-cover object-center"
              />
            </div>
          </div>

          <div className="mx-1 flex items-center gap-1" aria-hidden="true">
            <span className="h-1.5 w-1.5 rounded-full bg-leaf-deep/50 animate-pulse" />
            <span className="h-1.5 w-1.5 rounded-full bg-tea animate-pulse [animation-delay:180ms]" />
            <span className="h-1.5 w-1.5 rounded-full bg-leaf-deep animate-pulse [animation-delay:360ms]" />
          </div>

          <div className="relative grid h-24 w-24 place-items-center">
            <svg
              viewBox="0 0 100 100"
              className="sv-orbit-ccw pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <circle
                cx="50"
                cy="50"
                r="46"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeDasharray="48 180"
                strokeLinecap="round"
                className="text-tea-ink/75"
              />
            </svg>
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-leaf-deep text-white shadow-natural">
              <Icon name="telegram" size={28} className="sv-plane-glide" />
            </span>
          </div>
        </div>

        {/* Status Eyebrow */}
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-leaf-deep/20 bg-leaf-deep/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-leaf-deep dark:text-sprout">
          <span className="h-2 w-2 rounded-full bg-leaf-deep animate-ping" />
          <span>
            {status === "launching"
              ? `Connecting to ${STUVITY_BOOKS_HANDLE}`
              : status === "opened"
                ? `Opened ${STUVITY_BOOKS_HANDLE}`
                : "Redirect Paused"}
          </span>
        </div>

        <h1 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">
          Padhaku Corner Library
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-moss">
          {status === "launching"
            ? "Taking you straight to our official Telegram channel for NCERT notes, chapter summaries, worksheets & sample papers…"
            : "Your notes, board worksheets, and sample papers await inside the StuVity Books Telegram channel."}
        </p>

        {/* Launch Progress Bar */}
        {status === "launching" && (
          <div className="mx-auto mt-6 w-full max-w-xs overflow-hidden rounded-full bg-kraft-dark p-0.5">
            <div className="sv-portal-fill h-1.5 w-full rounded-full bg-gradient-to-r from-leaf-deep via-tea to-sprout" />
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <a
            href={STUVITY_BOOKS_URL}
            onClick={() => setStatus("opened")}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-leaf-deep px-6 py-3 text-sm font-semibold text-white shadow-natural transition-all hover:-translate-y-0.5 hover:bg-sprout-dark"
          >
            <Icon name="telegram" size={16} />
            <span>Open {STUVITY_BOOKS_HANDLE}</span>
            <Icon name="external" size={14} />
          </a>

          {status === "launching" ? (
            <Button
              variant="outline"
              onClick={() => setStatus("cancelled")}
            >
              Stay here
            </Button>
          ) : (
            <Link href={ROUTES.home}>
              <Button variant="outline" icon="home">
                Back to Home
              </Button>
            </Link>
          )}
        </div>

        <p className="mt-6 text-xs text-inksoft">
          Looking for cached files?{" "}
          <Link
            href={ROUTES.downloads}
            className="font-medium text-leaf-deep hover:text-tea-ink hover:underline"
          >
            View popular downloads →
          </Link>
        </p>
      </Card>
    </div>
  );
}
