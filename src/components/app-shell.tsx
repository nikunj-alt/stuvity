"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import { Brand } from "./brand";
import { Footer } from "./footer";
import { FocusTrap } from "./focus-trap";
import { Icon, type IconName } from "./icons";
import { PageBackdrop } from "./page-backdrop";
import { RouteProgress } from "./route-progress";
import { ThemeSwitcher } from "./theme-switcher";
import { Badge, cx } from "./ui";
import { MAIN_NAV, ROUTES, TELEGRAM_URL } from "@/lib/constants";
import { useDevice } from "@/lib/use-device";

const QUICK_ROUTES: ReadonlyArray<{
  label: string;
  desc: string;
  href: string;
  icon: IconName;
}> = [
  { label: "Home Studio", desc: "Overview, streak & today's timetable", href: ROUTES.home, icon: "home" },
  { label: "Gyani Baba", desc: "AI tutor with 5 adaptive learning modes", href: ROUTES.gyani, icon: "bot" },
  { label: "Punctual Pandit", desc: "Smart conflict-free study planner", href: ROUTES.pandit, icon: "calendar" },
  { label: "Padhaku Corner", desc: "Notes, worksheets & sample papers", href: ROUTES.library, icon: "library" },
  { label: "Chillama", desc: "Movies & anime break zone", href: ROUTES.chillama, icon: "gamepad" },
  { label: "Pricing", desc: "Free & Pro student plans", href: ROUTES.pricing, icon: "tag" },
  { label: "My Profile", desc: "Class, stream & study language", href: ROUTES.profile, icon: "user" },
  { label: "Settings", desc: "Palette, password & preferences", href: ROUTES.settings, icon: "settings" },
  { label: "Help & Support", desc: "FAQs & support tickets", href: ROUTES.support, icon: "help" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isGuest, profile, user, signOut } = useAuth();
  const { isPhone } = useDevice();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const userMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const isActive = (href: string) =>
    href !== ROUTES.home ? pathname.startsWith(href) : pathname === href;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === "Escape") {
        if (searchOpen) {
          setSearchOpen(false);
          searchTriggerRef.current?.focus();
        }
        if (userMenuOpen) {
          setUserMenuOpen(false);
          userMenuTriggerRef.current?.focus();
        }
        if (mobileOpen) {
          setMobileOpen(false);
          mobileMenuTriggerRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, userMenuOpen, mobileOpen]);

  const searchItems = [
    ...QUICK_ROUTES,
    ...(profile?.role === "admin"
      ? [{ label: "Admin Panel", desc: "Resources, quotes & support console", href: ROUTES.admin, icon: "shield" as IconName }]
      : []),
  ].filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q)
    );
  });

  const handleAccountMenuKeyDown = (e: React.KeyboardEvent) => {
    const menu = accountMenuRef.current;
    if (!menu) return;
    const items = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex = -1;
    switch (e.key) {
      case "ArrowDown":
        nextIndex = currentIndex + 1 >= items.length ? 0 : currentIndex + 1;
        break;
      case "ArrowUp":
        nextIndex = currentIndex - 1 < 0 ? items.length - 1 : currentIndex - 1;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = items.length - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    items[nextIndex]?.focus();
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await signOut();
    router.replace(ROUTES.login);
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-leaf-deep focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-natural"
      >
        Skip to content
      </a>
      <RouteProgress />
      <PageBackdrop />

      {/* Floating Pill Header — EcoBrew signature layout */}
      <header className="sticky top-2.5 sm:top-3 z-40 px-2.5 sm:px-6">
        <div className="glass-strong mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 sm:gap-3 rounded-full px-3 sm:px-6 shadow-natural">
          {/* Left: Brand mark */}
          <Link href={ROUTES.home} className="shrink-0 transition-opacity hover:opacity-90">
            <Brand size="sm" />
          </Link>

          {/* Center-left: Quick-jump search pill (Cmd+K) */}
          <div className="hidden max-w-xs flex-1 md:block">
            <button
              ref={searchTriggerRef}
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-haspopup="dialog"
              className="group flex min-w-0 w-full cursor-pointer items-center justify-between gap-2 rounded-full border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 px-3.5 py-1.5 text-xs text-stone transition-all hover:bg-white dark:hover:bg-white/10"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Icon name="search" size={14} className="text-tea-ink shrink-0" />
                <span className="truncate">Jump to tutor, planner, notes…</span>
              </span>
              <kbd className="hidden shrink-0 rounded-md bg-black/5 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-inksoft group-hover:bg-leaf-deep group-hover:text-white transition-colors sm:inline-block">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Center: Horizontal Desktop Nav Links */}
          <nav className="hidden xl:flex items-center gap-1" aria-label="Main">
            {MAIN_NAV.map((n) => {
              const active = isActive(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cx(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all",
                    active
                      ? "bg-leaf-deep text-white shadow-soft"
                      : "text-moss hover:bg-white/60 dark:hover:bg-white/10 hover:text-leaf-deep dark:hover:text-ink"
                  )}
                >
                  <Icon name={n.icon as IconName} size={14} />
                  <span>{n.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Theme switcher, Account menu, Mobile menu */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Quick search and jump"
              title="Quick search"
              aria-haspopup="dialog"
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/10 text-ink md:hidden"
            >
              <Icon name="search" size={18} />
            </button>

            <ThemeSwitcher compact />

            {/* Account dropdown */}
            <div className="relative">
              <button
                ref={userMenuTriggerRef}
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                className="flex h-9 sm:h-10 cursor-pointer items-center gap-1.5 sm:gap-2 rounded-full border border-black/10 dark:border-white/15 bg-white/70 dark:bg-white/10 pl-1.5 pr-2 sm:pl-2 sm:pr-3 text-xs font-semibold text-ink transition-all hover:bg-white dark:hover:bg-white/15"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-leaf-deep text-[11px] font-bold text-white">
                  {isGuest
                    ? "G"
                    : (profile?.full_name || user?.email || "S").charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[96px] truncate">
                  {isGuest ? "Guest" : profile?.full_name?.split(" ")[0] || "Account"}
                </span>
                <Icon name="chevronDown" size={13} className="hidden min-[400px]:inline opacity-70" />
              </button>

              {userMenuOpen && (
                <FocusTrap active={userMenuOpen} restoreFocusRef={userMenuTriggerRef}>
                  <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                  <div
                    ref={accountMenuRef}
                    role="menu"
                    aria-label="Account options"
                    onKeyDown={handleAccountMenuKeyDown}
                    className="sv-pop glass-strong absolute right-0 top-12 z-50 w-56 rounded-2xl p-2 shadow-natural"
                  >
                    <div className="border-b border-line px-3 py-2">
                      <p className="truncate text-xs font-semibold text-ink">
                        {isGuest ? "Guest Demo" : profile?.full_name || "Student"}
                      </p>
                      <p className="truncate text-[11px] text-inksoft">
                        {isGuest ? "Sign in to save progress" : profile?.email || user?.email}
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        role="menuitem"
                        href={ROUTES.profile}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Icon name="user" size={14} /> My Profile
                      </Link>
                      <Link
                        role="menuitem"
                        href={ROUTES.settings}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Icon name="settings" size={14} /> Settings
                      </Link>
                      <Link
                        role="menuitem"
                        href={ROUTES.support}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Icon name="help" size={14} /> Help &amp; Support
                      </Link>
                      {profile?.role === "admin" && (
                        <Link
                          role="menuitem"
                          href={ROUTES.admin}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-leaf-deep dark:text-sprout hover:bg-leaf-deep/10"
                        >
                          <Icon name="shield" size={14} /> Admin Panel
                        </Link>
                      )}
                      <button
                        role="menuitem"
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-500/10"
                      >
                        <Icon name="logOut" size={14} /> {isGuest ? "Exit Guest" : "Sign out"}
                      </button>
                    </div>
                  </div>
                </FocusTrap>
              )}
            </div>

            {/* Mobile/tablet drawer trigger */}
            {!isPhone && (
              <button
                ref={mobileMenuTriggerRef}
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Open navigation menu"
                aria-haspopup="dialog"
                aria-expanded={mobileOpen}
                className="grid h-9 w-9 sm:h-10 sm:w-10 cursor-pointer place-items-center rounded-full border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/10 text-ink xl:hidden"
              >
                <Icon name="menu" size={17} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Navigation Drawer — phones use the bottom dock as their single primary nav */}
      {!isPhone && mobileOpen && (
        <FocusTrap active={mobileOpen} restoreFocusRef={mobileMenuTriggerRef}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 xl:hidden"
        >
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => {
              setMobileOpen(false);
              mobileMenuTriggerRef.current?.focus();
            }}
          />
          <aside className="sv-pop glass-strong absolute inset-y-0 right-0 flex w-72 flex-col shadow-natural">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Brand size="sm" />
              <button
                onClick={() => {
                  setMobileOpen(false);
                  mobileMenuTriggerRef.current?.focus();
                }}
                aria-label="Close menu"
                className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-line text-inksoft hover:text-ink"
              >
                <Icon name="x" size={17} />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {MAIN_NAV.map((n) => {
                const active = isActive(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setMobileOpen(false)}
                    className={cx(
                      "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-leaf-deep text-white"
                        : "text-ink hover:bg-black/5 dark:hover:bg-white/5"
                    )}
                  >
                    <Icon name={n.icon as IconName} size={18} />
                    <span>{n.label}</span>
                  </Link>
                );
              })}
              <div className="my-2 border-t border-line pt-2 space-y-1">
                <Link href={ROUTES.profile} onClick={() => setMobileOpen(false)} className="flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm text-inksoft hover:text-ink">
                  <Icon name="user" size={18} /> My Profile
                </Link>
                <Link href={ROUTES.settings} onClick={() => setMobileOpen(false)} className="flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm text-inksoft hover:text-ink">
                  <Icon name="settings" size={18} /> Settings
                </Link>
                <Link href={ROUTES.support} onClick={() => setMobileOpen(false)} className="flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm text-inksoft hover:text-ink">
                  <Icon name="help" size={18} /> Help &amp; Support
                </Link>
                {profile?.role === "admin" && (
                  <Link href={ROUTES.admin} onClick={() => setMobileOpen(false)} className="flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold text-leaf-deep dark:text-sprout">
                    <Icon name="shield" size={18} /> Admin Panel
                  </Link>
                )}
              </div>
            </nav>
            <div className="space-y-3 border-t border-line p-4">
              <ThemeSwitcher />
              <a
                href={TELEGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-xs font-medium text-inksoft hover:text-leaf-deep"
              >
                <Icon name="telegram" size={16} /> Telegram Community
                <Icon name="external" size={12} className="ml-auto" />
              </a>
            </div>
          </aside>
        </div>
        </FocusTrap>
      )}

      {/* Command Search Modal (Cmd+K) */}
      {searchOpen && (
        <FocusTrap active={searchOpen} restoreFocusRef={searchTriggerRef}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick search"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 p-4 pt-20 backdrop-blur-md sm:pt-28"
          onClick={() => {
            setSearchOpen(false);
            searchTriggerRef.current?.focus();
          }}
        >
          <div
            className="sv-pop glass-strong w-full max-w-xl overflow-hidden rounded-2xl p-4 shadow-natural sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line pb-3">
              <Icon name="search" size={18} className="text-tea-ink shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to a study tool or page…"
                aria-label="Search tools and pages"
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-inksoft"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  searchTriggerRef.current?.focus();
                }}
                aria-label="Close search"
                className="cursor-pointer rounded-md border border-line px-2 py-0.5 font-mono text-[10px] text-inksoft"
              >
                ESC
              </button>
            </div>
            <div className="mt-3 max-h-80 space-y-1 overflow-y-auto">
              {searchItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                  }}
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-leaf-deep/10"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-leaf-deep/10 text-leaf-deep dark:text-sprout">
                      <Icon name={item.icon} size={16} />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ink">{item.label}</p>
                      <p className="text-xs text-inksoft">{item.desc}</p>
                    </div>
                  </div>
                  <Icon name="arrowRight" size={14} className="text-inksoft" />
                </Link>
              ))}
            </div>
          </div>
        </div>
        </FocusTrap>
      )}

      {/* Main Content */}
      <main
        id="main-content"
        key={pathname}
        className="sv-fade-up mx-auto w-full max-w-7xl flex-1 px-3.5 py-5 sm:px-6 sm:py-8 lg:px-8"
      >
        {isGuest && (
          <div className="mb-5 flex justify-end">
            <Badge tone="accent">
              <Icon name="eye" size={12} /> Guest Demo Mode
            </Badge>
          </div>
        )}
        {children}
      </main>

      {/* EcoBrew-style Editorial Footer (with bottom clearance for phone dock) */}
      <div className={isPhone ? "pb-20" : "pb-20 md:pb-0"}>
        <Footer />
      </div>

      {/* Phone-only floating bottom navigation dock — keeps laptop UI completely untouched */}
      <nav
        aria-label="Phone bottom navigation"
        className={cx(
          "glass-strong fixed inset-x-3 bottom-3 z-40 flex items-center justify-around gap-1 rounded-full p-1.5 shadow-natural",
          !isPhone && "md:hidden"
        )}
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
      >
        {MAIN_NAV.map((n) => {
          const active = isActive(n.href);
          const shortLabel =
            n.label === "Gyani Baba"
              ? "Gyani"
              : n.label === "Punctual Pandit"
                ? "Pandit"
                : n.label === "Padhaku Corner"
                  ? "Library"
                  : n.label;
          return (
            <Link
              key={n.href}
              href={n.href}
              className={cx(
                "flex min-w-0 min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1.5 py-1.5 text-[10px] font-semibold transition-all",
                active
                  ? "bg-leaf-deep text-white shadow-soft"
                  : "text-inksoft hover:text-ink"
              )}
            >
              <Icon name={n.icon as IconName} size={16} />
              <span className="max-w-full truncate">{shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
