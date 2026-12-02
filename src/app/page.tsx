"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { Brand } from "@/components/brand";
import { PageBackdrop } from "@/components/page-backdrop";
import { Spinner } from "@/components/ui";

export default function HomePage() {
  const { user, loading, isGuest } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If an OAuth/auth callback lands on "/" (e.g. Supabase Site URL fallback),
    // hand off to /auth/callback before bouncing to /login.
    const params = new URLSearchParams(window.location.search);
    if (params.has("code") || params.has("error")) {
      window.location.replace(`/auth/callback${window.location.search}`);
      return;
    }
    if (loading) return;
    if (user || isGuest) router.replace("/home");
    else router.replace("/login");
  }, [user, loading, isGuest, router]);

  return (
    <div className="relative grid min-h-screen place-items-center">
      <PageBackdrop forcedSrc="/backdrops/auth.jpg" />
      <div className="sv-pop flex flex-col items-center gap-4 rounded-3xl border border-line bg-surface/75 px-10 py-8 shadow-clay-lg backdrop-blur-xl">
        <div className="sv-float">
          <Brand size="lg" />
        </div>
        <Spinner className="h-6 w-6" />
      </div>
    </div>
  );
}
