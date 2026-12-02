"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { BrandLoader } from "@/components/brand-loader";

export default function HomePage() {
  const { user, loading, isGuest } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("code") || params.has("error")) {
      window.location.replace(`/auth/callback${window.location.search}`);
      return;
    }
    if (loading) return;
    if (user || isGuest) router.replace("/home");
    else router.replace("/login");
  }, [user, loading, isGuest, router]);

  return <BrandLoader label="Entering StuVity studio…" backdropSrc="/backdrops/auth.jpg" />;
}
