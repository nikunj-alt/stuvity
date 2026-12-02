"use client";

import Link from "next/link";
import { Card } from "@/components/ui";
import { Icon } from "@/components/icons";
import { MOVIES_URL, ANIME_URL } from "@/lib/constants";

const ZONES = [
  {
    title: "Movies",
    desc: "Stream films and series to unwind.",
    url: MOVIES_URL,
    icon: "film",
    tone: "from-brand to-brand-strong",
    fg: "text-white",
    label: "external",
  },
  {
    title: "Anime",
    desc: "Binge your favourite anime series.",
    url: ANIME_URL,
    icon: "tv",
    tone: "from-secondary to-accent",
    fg: "text-slate-950",
    label: "external",
  },
] as const;

export default function ChillamaPage() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col items-center text-center">
        <span className="sv-float mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand via-brand-soft to-accent text-white shadow-clay">
          <Icon name="gamepad" size={28} />
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Chillama</h1>
        <p className="mt-2 max-w-md text-sm text-inksoft">
          Your break zone. Step away from study, recharge, and come back stronger.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {ZONES.map((z, idx) => (
          <a
            key={z.title}
            href={z.url}
            target="_blank"
            rel="noreferrer"
            style={{ "--stagger-index": idx } as React.CSSProperties}
            className="sv-stagger group block"
          >
            <Card glow className="relative overflow-hidden p-6 transition-all duration-300 hover:scale-[1.02] hover:border-brand/50">
              <div className={`sv-aurora-1 absolute -right-10 -top-10 h-44 w-44 rounded-full bg-gradient-to-br ${z.tone} opacity-35 blur-2xl transition-opacity group-hover:opacity-55`} />
              <div className="relative flex items-start justify-between">
                <span className={`sv-float grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br ${z.tone} ${z.fg} shadow-lg shadow-brand/30`}>
                  <Icon name={z.icon} size={26} />
                </span>
                <span className="rounded-full border border-brand/25 bg-brand-faint px-3 py-1 text-xs font-semibold text-brand dark:text-brand-soft">
                  External ↗
                </span>
              </div>
              <h2 className="relative mt-5 text-xl font-extrabold text-ink">{z.title}</h2>
              <p className="relative mt-1 text-sm text-inksoft">{z.desc}</p>
              <p className="relative mt-4 text-sm font-semibold text-brand transition-transform group-hover:translate-x-1">
                Open {z.title} →
              </p>
            </Card>
          </a>
        ))}
      </div>

      <div className="grid gap-4 text-center sm:grid-cols-3">
        <Card glow className="sv-stagger p-5" style={{ "--stagger-index": 2 } as React.CSSProperties}>
          <Icon name="shield" size={22} className="mx-auto text-positive" />
          <p className="mt-2 text-sm text-inksoft">Sites open in new tabs</p>
        </Card>
        <Card glow className="sv-stagger p-5" style={{ "--stagger-index": 3 } as React.CSSProperties}>
          <Icon name="clock" size={22} className="mx-auto text-accent" />
          <p className="mt-2 text-sm text-inksoft">Take a mindful break</p>
        </Card>
        <Card glow className="sv-stagger p-5" style={{ "--stagger-index": 4 } as React.CSSProperties}>
          <Icon name="rocket" size={22} className="mx-auto text-brand" />
          <p className="mt-2 text-sm text-inksoft">Return to study anytime</p>
        </Card>
      </div>

      <div className="text-center">
        <Link
          href="/home"
          className="sv-shimmer-hover sv-gradient-flow inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand via-brand-soft to-positive px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition-transform hover:scale-105"
        >
          <Icon name="home" size={16} />
          Back to study
        </Link>
      </div>
    </div>
  );
}
