"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./auth-provider";
import { useTheme } from "./theme-provider";
import { Brand } from "./brand";
import { Icon } from "./icons";
import { Badge, cx } from "./ui";
import { MAIN_NAV, ROUTES, TELEGRAM_URL } from "@/lib/constants";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isGuest, profile, user } = useAuth();
  const { theme, toggle } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href !== ROUTES.home ? pathname.startsWith(href) : pathname === href;

  const navLink = (href: string, label: string, icon: string) => (
    <Link
      key={href}
      href={href}
      onClick={() => setMobileOpen(false)}
      className={cx(
        "flex items-center gap-3 rounded-[var(--radius-btn)] px-3 py-2.5 text-sm font-medium transition-all duration-200",
        isActive(href)
          ? "bg-brand-faint text-brand-strong shadow-[0_0_18px_rgba(75,47,143,0.25)] clay-inset ring-1 ring-brand/20"
          : "text-inksoft hover:bg-surface2 hover:text-ink"
      )}
    >
      <Icon name={icon as never} size={19} />
      <span>{label}</span>
    </Link>
  );

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface/70 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center border-b border-line px-5">
          <Link href={ROUTES.home}>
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
        <div className="border-t border-line p-3">
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-[var(--radius-btn)] px-3 py-2.5 text-sm font-medium text-inksoft transition-all duration-200 hover:bg-surface2 hover:text-ink"
          >
            <Icon name="telegram" size={19} />
            <span>Telegram Community</span>
            <Icon name="external" size={14} className="ml-auto" />
          </a>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <Link href={ROUTES.home}>
          <Brand size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            aria-label="Toggle theme"
            className="grid h-10 w-10 place-items-center rounded-[var(--radius-btn)] border-2 border-line text-inksoft transition-colors hover:bg-surface2 hover:border-brand/25"
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} size={19} />
          </button>
          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Open menu"
            className="grid h-10 w-10 place-items-center rounded-[var(--radius-btn)] border-2 border-line text-inksoft transition-colors hover:bg-surface2 hover:border-brand/25"
          >
            <Icon name="menu" size={20} />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-72 flex-col bg-surface shadow-clay-lg">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Brand size="sm" />
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="grid h-9 w-9 place-items-center rounded-[var(--radius-btn)] border-2 border-line text-inksoft transition-colors hover:bg-surface2 hover:border-brand/25"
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
            <div className="flex items-center justify-between border-t border-line p-4">
              <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm font-medium text-inksoft hover:text-ink">
                <Icon name="telegram" size={18} />
                Telegram
              </a>
              <button onClick={toggle} className="text-inksoft hover:text-ink" aria-label="Toggle theme">
                <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        {/* Inline user strip for guest notice (top-right, desktop) */}
        <div className="pointer-events-none fixed right-5 top-5 z-20 hidden lg:block">
          {isGuest && (
            <Badge tone="accent" className="pointer-events-auto shadow-clay">
              <Icon name="eye" size={13} /> Guest demo
            </Badge>
          )}
          {!isGuest && user && profile && (
            <div className="pointer-events-auto flex items-center gap-2">
              <Badge tone="brand" className="shadow-clay">
                {profile.full_name?.split(" ")[0] || "Student"}
              </Badge>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
