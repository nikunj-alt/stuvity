import Image from "next/image";
import Link from "next/link";
import { APP_EMAIL, MAIN_NAV, ROUTES, TELEGRAM_URL } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-leaf-deep/20 bg-[var(--sv-night-bg)] pt-16 pb-8 text-[var(--sv-night-ink)]">
      {/* Background ambient lighting */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at bottom, rgba(30,122,95,0.4) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top 4-column footer links */}
        <div className="grid gap-10 border-b border-white/10 pb-16 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="relative aspect-square h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-emerald-400/40 shadow-soft">
                <Image
                  src="/logo.png"
                  alt="StuVity Logo"
                  fill
                  sizes="40px"
                  className="object-cover object-center scale-[1.08]"
                />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                StuVity
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--sv-night-muted)]">
              An independent AI study studio for Classes 8–12, uniting personal tutoring, calm timetables, and curated board resources in one place.
            </p>
            <div className="mt-4 flex items-center gap-2 text-[11px] text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Classes 8–12 &bull; Study With Velocity</span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--sv-night-gold)]">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              {MAIN_NAV.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[var(--sv-night-muted)] transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={ROUTES.profile}
                  className="text-[var(--sv-night-muted)] transition-colors hover:text-white"
                >
                  My Profile
                </Link>
              </li>
              <li>
                <Link
                  href={ROUTES.settings}
                  className="text-[var(--sv-night-muted)] transition-colors hover:text-white"
                >
                  Settings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--sv-night-gold)]">
              Advisory &amp; Contact
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[var(--sv-night-muted)]">
              <li>
                <a
                  href={`mailto:${APP_EMAIL}`}
                  className="transition-colors hover:text-white"
                >
                  {APP_EMAIL}
                </a>
              </li>
              <li>
                <Link
                  href={ROUTES.support}
                  className="transition-colors hover:text-white"
                >
                  Help &amp; Support
                </Link>
              </li>
              <li>
                <Link
                  href={ROUTES.contact}
                  className="transition-colors hover:text-white"
                >
                  Contact Team
                </Link>
              </li>
              <li>
                <a
                  href={TELEGRAM_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-white"
                >
                  Telegram Community
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--sv-night-gold)]">
              The Study Promise
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-[var(--sv-night-muted)]">
              Built to keep student focus calm and clutter-free — structured explanations, conflict-free study blocks, and distraction-aware breaks.
            </p>
            <div className="mt-4 rounded-xl border border-white/5 bg-white/5 p-3">
              <p className="text-[11px] font-medium text-white/90">
                Stuck on a tough concept?
              </p>
              <Link
                href={ROUTES.gyani}
                className="mt-0.5 inline-block text-[11px] text-emerald-300 hover:underline"
              >
                Ask Gyani Baba AI &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Giant Typographic Brand Banner */}
        <div className="overflow-hidden py-12 text-center select-none sm:py-16">
          <div className="relative mx-auto mb-5 aspect-square h-20 w-20 overflow-hidden rounded-full bg-white ring-2 ring-emerald-400/35 shadow-natural sm:h-24 sm:w-24">
            <Image
              src="/logo.png"
              alt="StuVity Emblem"
              fill
              sizes="96px"
              className="object-cover object-center scale-[1.08]"
            />
          </div>
          <div className="relative inline-block w-full">
            <span
              className="font-display text-[14vw] font-black uppercase leading-none tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-white/25 via-emerald-500/15 to-transparent transition-all hover:from-white/40 hover:via-emerald-400/30 sm:text-[13vw]"
              style={{
                textShadow: "0 0 80px rgba(30,122,95,0.2)",
              }}
            >
              STUVITY
            </span>
            <div className="mt-[-2vw] flex items-center justify-center gap-3 sm:mt-[-2.5vw]">
              <span className="h-px w-12 bg-[var(--sv-night-gold)]/40 sm:w-24" />
              <span className="font-display text-xs font-semibold uppercase tracking-[0.35em] text-[var(--sv-night-gold)] sm:text-sm">
                STUDY WITH VELOCITY
              </span>
              <span className="h-px w-12 bg-[var(--sv-night-gold)]/40 sm:w-24" />
            </div>
          </div>
        </div>

        {/* Bottom copyright row */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-[11px] text-[var(--sv-night-muted)] sm:flex-row">
          <span>&copy; 2026 StuVity. All rights reserved.</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href={ROUTES.privacy} className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <span>&bull;</span>
            <Link href={ROUTES.terms} className="transition-colors hover:text-white">
              Terms of Use
            </Link>
            <span>&bull;</span>
            <Link href={ROUTES.admin} className="transition-colors hover:text-white">
              Admin Access
            </Link>
            <span>&bull;</span>
            <span>Classes 8–12 &bull; AI Study Studio</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
