"use client";

import Link from "next/link";
import { Card, SectionTitle } from "@/components/ui";
import { Icon } from "@/components/icons";
import { MOVIES_URL, ANIME_URL } from "@/lib/constants";

const ZONES = [
  {
    title: "Movies",
    desc: "Stream films and documentaries to step back and reset.",
    url: MOVIES_URL,
    icon: "film",
    accent: "bg-leaf-deep/12 text-leaf-deep",
  },
  {
    title: "Anime",
    desc: "Unwind with your favourite episodes between study blocks.",
    url: ANIME_URL,
    icon: "tv",
    accent: "bg-tea/15 text-tea-ink",
  },
] as const;

export default function ChillamaPage() {
  return (
    <div className="space-y-10">
      <div className="max-w-2xl">
        <SectionTitle
          eyebrow="Break Lounge"
          title="Chillama"
          subtitle="Step away from your desk for a mindful break, recharge, and come back with clear focus."
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {ZONES.map((z, idx) => (
          <a
            key={z.title}
            href={z.url}
            target="_blank"
            rel="noreferrer"
            style={{ "--stagger-index": idx } as React.CSSProperties}
            className="sv-stagger group block cursor-pointer"
          >
            <Card glow className="relative overflow-hidden p-7">
              <div className="flex items-start justify-between">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${z.accent}`}>
                  <Icon name={z.icon} size={24} />
                </span>
                <span className="rounded-full border border-line bg-kraft px-3 py-1 text-xs font-medium text-inksoft">
                  External ↗
                </span>
              </div>
              <h2 className="mt-6 font-display text-2xl font-medium text-ink">{z.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-moss">{z.desc}</p>
              <p className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-leaf-deep transition-transform group-hover:translate-x-1">
                Open {z.title} →
              </p>
            </Card>
          </a>
        ))}
      </div>

      <div className="grid gap-4 text-center sm:grid-cols-3">
        <Card className="sv-stagger p-5" style={{ "--stagger-index": 2 } as React.CSSProperties}>
          <Icon name="shield" size={20} className="mx-auto text-leaf-deep" />
          <p className="mt-2 text-sm text-moss">Opens safely in a new tab</p>
        </Card>
        <Card className="sv-stagger p-5" style={{ "--stagger-index": 3 } as React.CSSProperties}>
          <Icon name="clock" size={20} className="mx-auto text-tea-ink" />
          <p className="mt-2 text-sm text-moss">Keep breaks intentional</p>
        </Card>
        <Card className="sv-stagger p-5" style={{ "--stagger-index": 4 } as React.CSSProperties}>
          <Icon name="rocket" size={20} className="mx-auto text-leaf-deep" />
          <p className="mt-2 text-sm text-moss">Return to your timetable anytime</p>
        </Card>
      </div>

      <div>
        <Link
          href="/home"
          className="inline-flex items-center gap-2 rounded-full bg-leaf-deep px-6 py-3 text-sm font-medium text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-sprout-dark hover:shadow-natural"
        >
          <Icon name="home" size={16} />
          Back to study studio
        </Link>
      </div>
    </div>
  );
}
