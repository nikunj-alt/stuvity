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
    tone: "from-fuchsia-500 to-purple-600",
    label: "external",
  },
  {
    title: "Anime",
    desc: "Binge your favourite anime series.",
    url: ANIME_URL,
    icon: "tv",
    tone: "from-orange-500 to-rose-500",
    label: "external",
  },
] as const;

export default function ChillamaPage() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-white">Chillama 🎮</h1>
        <p className="mt-2 text-sm text-white/60">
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
            <Card className="relative overflow-hidden border-white/10 bg-white/5 p-6 backdrop-blur transition-transform hover:scale-[1.02]">
              <div className={`absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gradient-to-br ${z.tone} opacity-20 blur-2xl`} />
              <div className="relative flex items-start justify-between">
                <span className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br ${z.tone} text-white shadow-lg`}>
                  <Icon name={z.icon} size={26} />
                </span>
                <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/60">
                  External ↗
                </span>
              </div>
              <h2 className="relative mt-5 text-xl font-extrabold text-white">{z.title}</h2>
              <p className="relative mt-1 text-sm text-white/60">{z.desc}</p>
              <p className="relative mt-4 text-sm font-medium text-white/80 transition-colors group-hover:text-white">
                Open {z.title} →
              </p>
            </Card>
          </a>
        ))}
      </div>

      <div className="grid gap-4 text-center sm:grid-cols-3">
        <Card className="border-white/10 bg-white/5 p-5">
          <Icon name="shield" size={22} className="mx-auto text-white/70" />
          <p className="mt-2 text-sm text-white/70">Sites open in new tabs</p>
        </Card>
        <Card className="border-white/10 bg-white/5 p-5">
          <Icon name="clock" size={22} className="mx-auto text-white/70" />
          <p className="mt-2 text-sm text-white/70">Take a mindful break</p>
        </Card>
        <Card className="border-white/10 bg-white/5 p-5">
          <Icon name="rocket" size={22} className="mx-auto text-white/70" />
          <p className="mt-2 text-sm text-white/70">Return to study anytime</p>
        </Card>
      </div>

      <div className="text-center">
        <a
          href="/home"
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
        >
          <Icon name="home" size={16} />
          Back to study
        </a>
      </div>
    </div>
  );
}
