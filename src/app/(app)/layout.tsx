"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { Brand } from "@/components/brand";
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
      <div className="grid min-h-screen place-items-center bg-warm">
        <div className="flex flex-col items-center gap-4">
          <Brand size="lg" />
          <Spinner className="h-6 w-6" />
        </div>
      </div>
    );
  }

  if (!user && !isGuest) return null;

  return <AppShell>{children}</AppShell>;
}
