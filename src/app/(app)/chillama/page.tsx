"use client";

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
    fg: "text-brand-faint",
    label: "external",
  },
  {
    title: "Anime",
    desc: "Binge your favourite anime series.",
    url: ANIME_URL,
    icon: "tv",
    tone: "from-secondary to-accent",
    fg: "text-ink",
    label: "external",
  },
] as const;

export default function ChillamaPage() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-ink">Chillama 🎮</h1>
        <p className="mt-2 text-sm text-inksoft">
          Your break zone. Step away from study, recharge, and come back stronger.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {ZONES.map((z) => (
          <a
            key={z.title}
            href={z.url}
            target="_blank"
            rel="noreferrer"
            className="group block"
          >
            <Card className="relative overflow-hidden p-6 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:border-brand/40 hover:shadow-lg hover:shadow-brand/20">
              <div className={`absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gradient-to-br ${z.tone} opacity-30 blur-2xl`} />
              <div className="relative flex items-start justify-between">
                <span className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br ${z.tone} ${z.fg} shadow-lg shadow-brand/30`}>
                  <Icon name={z.icon} size={26} />
                </span>
                <span className="rounded-full border border-brand/25 bg-brand-faint px-3 py-1 text-xs font-semibold text-brand">
                  External ↗
                </span>
              </div>
              <h2 className="relative mt-5 text-xl font-extrabold text-ink">{z.title}</h2>
              <p className="relative mt-1 text-sm text-inksoft">{z.desc}</p>
              <p className="relative mt-4 text-sm font-medium text-brand transition-colors group-hover:text-ink">
                Open {z.title} →
              </p>
            </Card>
          </a>
        ))}
      </div>

      <div className="grid gap-4 text-center sm:grid-cols-3">
        <Card className="p-5">
          <Icon name="shield" size={22} className="mx-auto text-positive" />
          <p className="mt-2 text-sm text-inksoft">Sites open in new tabs</p>
        </Card>
        <Card className="p-5">
          <Icon name="clock" size={22} className="mx-auto text-accent" />
          <p className="mt-2 text-sm text-inksoft">Take a mindful break</p>
        </Card>
        <Card className="p-5">
          <Icon name="rocket" size={22} className="mx-auto text-brand" />
          <p className="mt-2 text-sm text-inksoft">Return to study anytime</p>
        </Card>
      </div>

      <div className="text-center">
        <a
          href="/home"
          className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-brand-faint shadow-lg shadow-brand/30 transition-colors hover:bg-brand-strong"
        >
          <Icon name="home" size={16} />
          Back to study
        </a>
      </div>
    </div>
  );
}
