import Link from "next/link";
import { Brand } from "@/components/brand";
import { CanonicalOriginGuard } from "@/components/canonical-origin-guard";
import { PageBackdrop } from "@/components/page-backdrop";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { APP_EMAIL } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CanonicalOriginGuard />
      <PageBackdrop forcedSrc="/backdrops/auth.jpg" />
      <div className="relative flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-surface/65 px-5 backdrop-blur-xl">
          <Link href="/login" className="transition-transform hover:scale-[1.02]">
            <Brand size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href={`mailto:${APP_EMAIL}`}
              className="flex items-center gap-2 text-sm font-medium text-inksoft transition-colors hover:text-brand"
            >
              <span className="hidden sm:inline">Need help?</span> {APP_EMAIL}
            </Link>
            <ThemeSwitcher compact />
          </div>
        </header>
        <main className="sv-fade-up flex flex-1 items-center justify-center px-4 py-10">
          {children}
        </main>
        <footer className="border-t border-line bg-surface/50 py-4 text-center text-xs text-inksoft backdrop-blur-md">
          StuVity — Study With Velocity ·{" "}
          <a href={`mailto:${APP_EMAIL}`} className="hover:text-brand">
            {APP_EMAIL}
          </a>
        </footer>
      </div>
    </>
  );
}
