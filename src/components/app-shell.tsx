"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./auth-provider";
import { Brand } from "./brand";
import { Icon } from "./icons";
import { PageBackdrop } from "./page-backdrop";
import { ThemeSwitcher } from "./theme-switcher";
import { Badge, cx } from "./ui";
import { MAIN_NAV, ROUTES, TELEGRAM_URL } from "@/lib/constants";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isGuest, profile, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href !== ROUTES.home ? pathname.startsWith(href) : pathname === href;

  const navLink = (href: string, label: string, icon: string) => {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        onClick={() => setMobileOpen(false)}
        className={cx(
          "group relative flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[var(--radius-btn)] px-3 py-2.5 text-sm font-medium transition-all duration-200",
          active
            ? "bg-brand-faint text-brand dark:text-brand-soft shadow-[0_0_24px_-4px_var(--sv-primary)] clay-inset ring-1 ring-brand/30"
            : "text-inksoft hover:bg-surface2/80 hover:text-ink hover:translate-x-0.5"
        )}
      >
        {active && (
          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-brand to-positive" />
        )}
        <Icon
          name={icon as never}
          size={19}
          className={cx(
            "transition-transform duration-200",
            active ? "scale-105 text-brand" : "group-hover:scale-110"
          )}
        />
        <span>{label}</span>
      </Link>
    );
  };

  return (
    <div className="relative min-h-screen">
      <PageBackdrop />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface/65 backdrop-blur-2xl lg:flex">
        <div className="flex h-16 items-center border-b border-line px-5">
          <Link href={ROUTES.home} className="transition-transform hover:scale-[1.02]">
            <Brand size="sm" />
          </Link>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {MAIN_NAV.map((n) => navLink(n.href, n.label, n.icon))}
        </nav>
        <div className="space-y-1 border-t border-line p-3">
          {navLink(ROUTES.profile, "My Profile", "user")}
          {navLink(ROUTES.settings, "Settings", "settings")}
          {navLink(ROUTES.support, "Help & Support", "help")}
          {profile?.role === "admin" && navLink(ROUTES.admin, "Admin", "shield")}
        </div>
        <div className="space-y-2 border-t border-line p-3">
          <ThemeSwitcher />
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-[var(--radius-btn)] px-3 py-2 text-xs font-semibold text-inksoft transition-all duration-200 hover:bg-surface2/80 hover:text-ink"
          >
            <Icon name="telegram" size={17} />
            <span>Telegram Community</span>
            <Icon name="external" size={13} className="ml-auto opacity-75" />
          </a>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-surface/75 px-4 backdrop-blur-xl lg:hidden">
        <Link href={ROUTES.home}>
          <Brand size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeSwitcher compact />
          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Open menu"
            className="grid h-11 w-11 cursor-pointer place-items-center rounded-[var(--radius-btn)] border border-line bg-surface/80 text-inksoft transition-colors hover:bg-surface2 hover:border-brand/35"
          >
            <Icon name="menu" size={20} />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="sv-pop absolute inset-y-0 right-0 flex w-72 flex-col border-l border-line bg-surface/92 shadow-clay-lg backdrop-blur-2xl">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Brand size="sm" />
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="grid h-9 w-9 place-items-center rounded-[var(--radius-btn)] border border-line text-inksoft transition-colors hover:bg-surface2 hover:border-brand/35"
              >
                <Icon name="x" size={18} />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {MAIN_NAV.map((n) => navLink(n.href, n.label, n.icon))}
            </nav>
            <div className="space-y-1 border-t border-line p-3">
              {navLink(ROUTES.profile, "My Profile", "user")}
              {navLink(ROUTES.settings, "Settings", "settings")}
              {navLink(ROUTES.support, "Help & Support", "help")}
              {profile?.role === "admin" && navLink(ROUTES.admin, "Admin", "shield")}
            </div>
            <div className="space-y-2 border-t border-line p-4">
              <ThemeSwitcher />
              <a
                href={TELEGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 pt-1 text-sm font-medium text-inksoft hover:text-ink"
              >
                <Icon name="telegram" size={18} />
                Telegram
                <Icon name="external" size={13} className="ml-auto" />
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* Main content with per-route entrance animation */}
      <div className="lg:pl-64">
        <main
          key={pathname}
          className="sv-fade-up mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>

        {/* Inline user strip (top-right, desktop) */}
        <div className="pointer-events-none fixed right-5 top-5 z-20 hidden lg:block">
          {isGuest && (
            <Badge tone="accent" className="pointer-events-auto shadow-clay backdrop-blur-md">
              <Icon name="eye" size={13} /> Guest demo
            </Badge>
          )}
          {!isGuest && user && profile && (
            <div className="pointer-events-auto flex items-center gap-2">
              <Badge tone="brand" className="shadow-clay backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-positive animate-pulse" />
                {profile.full_name?.split(" ")[0] || "Student"}
              </Badge>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
