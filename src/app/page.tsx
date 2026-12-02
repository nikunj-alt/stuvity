"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { Brand } from "@/components/brand";
import { Spinner } from "@/components/ui";

export default function HomePage() {
  const { user, loading, isGuest } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user || isGuest) router.replace("/home");
    else router.replace("/login");
  }, [user, loading, isGuest, router]);

  return (
    <div className="grid min-h-screen place-items-center bg-warm">
      <div className="flex flex-col items-center gap-4">
        <Brand size="lg" />
        <Spinner className="h-6 w-6" />
      </div>
    </div>
  );
}
