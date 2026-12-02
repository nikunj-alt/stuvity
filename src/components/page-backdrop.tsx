"use client";

import { usePathname } from "next/navigation";

const BACKDROP_MAP: Array<{ match: (path: string) => boolean; src: string }> = [
  {
    match: (p) =>
      p.startsWith("/login") ||
      p.startsWith("/register") ||
      p.startsWith("/forgot-password") ||
      p.startsWith("/onboarding"),
    src: "/backdrops/auth.jpg",
  },
  {
    match: (p) => p.startsWith("/gyani-baba"),
    src: "/backdrops/gyani.jpg",
  },
  {
    match: (p) => p.startsWith("/punctual-pandit"),
    src: "/backdrops/pandit.jpg",
  },
  {
    match: (p) => p.startsWith("/padhaku-corner"),
    src: "/backdrops/library.jpg",
  },
  {
    match: (p) => p.startsWith("/chillama"),
    src: "/backdrops/chillama.jpg",
  },
  {
    match: (p) => p.startsWith("/pricing"),
    src: "/backdrops/pricing.svg",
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
    src: "/backdrops/workspace.jpg",
  },
];

export function PageBackdrop({ forcedSrc }: { forcedSrc?: string }) {
  const pathname = usePathname() || "/home";
  const src =
    forcedSrc ??
    BACKDROP_MAP.find((entry) => entry.match(pathname))?.src ??
    "/backdrops/home.jpg";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      <div
        key={src}
        className="sv-backdrop-motion absolute -inset-3 bg-cover bg-center transition-opacity duration-700"
        style={{
          backgroundImage: `url("${src}")`,
          opacity: "var(--sv-backdrop-opacity)",
        }}
      />
      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{
          background:
            "linear-gradient(180deg, var(--sv-backdrop-scrim) 0%, var(--sv-backdrop-scrim) 100%)",
        }}
      />
    </div>
  );
}
