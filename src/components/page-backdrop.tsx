"use client";

import { usePathname } from "next/navigation";

interface BackdropSpec {
  src: string;
  accent: string;
}

const BACKDROP_MAP: Array<{ match: (path: string) => boolean; spec: BackdropSpec }> = [
  {
    match: (p) =>
      p.startsWith("/login") ||
      p.startsWith("/register") ||
      p.startsWith("/forgot-password") ||
      p.startsWith("/onboarding"),
    spec: { src: "/backdrops/auth.jpg", accent: "rgba(139, 92, 246, 0.24)" },
  },
  {
    match: (p) => p.startsWith("/gyani-baba"),
    spec: { src: "/backdrops/gyani.jpg", accent: "rgba(52, 211, 153, 0.22)" },
  },
  {
    match: (p) => p.startsWith("/punctual-pandit"),
    spec: { src: "/backdrops/pandit.jpg", accent: "rgba(245, 158, 11, 0.2)" },
  },
  {
    match: (p) => p.startsWith("/padhaku-corner"),
    spec: { src: "/backdrops/library.jpg", accent: "rgba(250, 204, 21, 0.18)" },
  },
  {
    match: (p) => p.startsWith("/chillama"),
    spec: { src: "/backdrops/chillama.jpg", accent: "rgba(251, 113, 133, 0.24)" },
  },
  {
    match: (p) => p.startsWith("/pricing"),
    spec: { src: "/backdrops/pricing.svg", accent: "rgba(16, 185, 129, 0.22)" },
  },
  {
    match: (p) =>
      p.startsWith("/profile") ||
      p.startsWith("/settings") ||
      p.startsWith("/support") ||
      p.startsWith("/contact") ||
      p.startsWith("/admin") ||
      p.startsWith("/privacy") ||
      p.startsWith("/terms"),
    spec: { src: "/backdrops/workspace.jpg", accent: "rgba(34, 211, 238, 0.2)" },
  },
];

const DEFAULT_BACKDROP: BackdropSpec = {
  src: "/backdrops/home.jpg",
  accent: "rgba(139, 92, 246, 0.22)",
};

export function PageBackdrop({ forcedSrc }: { forcedSrc?: string }) {
  const pathname = usePathname() || "/home";
  const matched =
    BACKDROP_MAP.find((entry) => entry.match(pathname))?.spec ?? DEFAULT_BACKDROP;
  const src = forcedSrc ?? matched.src;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Relatable generated artwork with gentle ambient drift */}
      <div
        key={src}
        className="sv-backdrop-motion absolute -inset-4 bg-cover bg-center transition-opacity duration-700"
        style={{
          backgroundImage: `url("${src}")`,
          opacity: "var(--sv-backdrop-opacity)",
        }}
      />

      {/* Theme-calibrated atmospheric scrim for crisp foreground legibility */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background: `radial-gradient(circle at 18% 18%, ${matched.accent}, transparent 55%), linear-gradient(180deg, var(--sv-backdrop-scrim) 0%, var(--sv-backdrop-scrim) 100%)`,
        }}
      />

      {/* Animated floating aurora orbs */}
      <div
        className="sv-aurora-1 absolute -left-24 -top-24 h-[28rem] w-[28rem] rounded-full blur-3xl"
        style={{ background: "var(--sv-orb-1)" }}
      />
      <div
        className="sv-aurora-2 absolute -bottom-28 -right-24 h-[30rem] w-[30rem] rounded-full blur-3xl"
        style={{ background: "var(--sv-orb-2)" }}
      />
      <div
        className="sv-aurora-1 absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full blur-3xl opacity-70"
        style={{ background: "var(--sv-orb-3)" }}
      />

      {/* Subtle architectural dot grid */}
      <div
        className="absolute inset-0 opacity-[0.04] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)",
          backgroundSize: "28px 28px",
        }}
      />
    </div>
  );
}
