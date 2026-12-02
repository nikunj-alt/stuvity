"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { Brand } from "@/components/brand";
import { PageBackdrop } from "@/components/page-backdrop";
import { Spinner } from "@/components/ui";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isGuest, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user && !isGuest) router.replace("/login");
  }, [user, isGuest, loading, router]);

  if (loading) {
    return (
      <div className="relative grid min-h-screen place-items-center">
        <PageBackdrop />
        <div className="sv-pop flex flex-col items-center gap-4 rounded-3xl border border-line bg-surface/75 px-10 py-8 shadow-clay-lg backdrop-blur-xl">
          <div className="sv-float">
            <Brand size="lg" />
          </div>
          <Spinner className="h-6 w-6" />
        </div>
      </div>
    );
  }

  if (!user && !isGuest) return null;

  return <AppShell>{children}</AppShell>;
}
