import Link from "next/link";
import { Brand } from "@/components/brand";
import { CanonicalOriginGuard } from "@/components/canonical-origin-guard";
import { APP_EMAIL } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CanonicalOriginGuard />
      <div className="flex min-h-screen flex-col bg-warm">
      <header className="flex h-16 items-center justify-between border-b border-line bg-surface px-5">
        <Link href="/login">
          <Brand size="sm" />
        </Link>
        <Link
          href={`mailto:${APP_EMAIL}`}
          className="flex items-center gap-2 text-sm font-medium text-inksoft hover:text-brand"
        >
          <span className="hidden sm:inline">Need help?</span> {APP_EMAIL}
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">{children}</main>
      <footer className="border-t border-line py-4 text-center text-xs text-inksoft">
        StuVity — Study With Velocity ·{" "}
        <a href={`mailto:${APP_EMAIL}`} className="hover:text-brand">
          {APP_EMAIL}
        </a>
      </footer>
      </div>
    </>
  );
}
