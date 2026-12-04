import Link from "next/link";
import { Brand } from "@/components/brand";
import { CanonicalOriginGuard } from "@/components/canonical-origin-guard";
import { Footer } from "@/components/footer";
import { PageBackdrop } from "@/components/page-backdrop";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { APP_EMAIL } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-leaf-deep focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-natural"
      >
        Skip to content
      </a>
      <CanonicalOriginGuard />
      <PageBackdrop forcedSrc="/backdrops/auth.jpg" />
      <div className="relative flex min-h-screen flex-col">
        <header className="sticky top-3 z-30 px-3 sm:px-6">
          <div className="glass-strong mx-auto flex h-16 max-w-6xl items-center justify-between rounded-full px-5 shadow-natural">
            <Link href="/login" className="transition-opacity hover:opacity-90">
              <Brand size="sm" />
            </Link>
            <div className="flex items-center gap-3">
              <Link
                href={`mailto:${APP_EMAIL}`}
                className="hidden text-xs font-medium text-moss transition-colors hover:text-leaf-deep sm:inline-flex"
              >
                Need help? {APP_EMAIL}
              </Link>
              <ThemeSwitcher compact />
            </div>
          </div>
        </header>
        <main id="main-content" className="sv-fade-up flex flex-1 items-center justify-center px-4 py-12">
          {children}
        </main>
        <Footer />
      </div>
    </>
  );
}
