"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { BrandLoader } from "@/components/brand-loader";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isGuest, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user && !isGuest) router.replace("/login");
  }, [user, isGuest, loading, router]);

  if (loading) {
    return <BrandLoader label="Loading your workspace…" />;
  }

  if (!user && !isGuest) return null;

  return <AppShell>{children}</AppShell>;
}
