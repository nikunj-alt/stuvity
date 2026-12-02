"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
  isSupabaseConfigured,
  migrateLegacySession,
  supabase,
} from "@/lib/supabase/client";
import { endGuest, isGuestMode, startGuest } from "@/lib/guest";
import type { Database } from "@/lib/supabase/database.types";

type Profile = Database["stuvity"]["Tables"]["profiles"]["Row"];

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  isGuest: boolean;
  startGuestSession: () => void;
  endGuestSession: () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [isGuest, setIsGuest] = useState(() => isGuestMode());

  const refreshProfile = useCallback(async () => {
    if (!user || !isSupabaseConfigured) return;
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (!error && data) setProfile(data);
    else setProfile(null);
  }, [user]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        setSession(data.session);
        setUser(data.session?.user ?? null);
        if (!data.session) {
          // Migrate a legacy localStorage session into cookies (see client.ts).
          await migrateLegacySession();
        }
      } finally {
        setLoading(false);
      }
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (!newSession) {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    let ignore = false;
    (async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (ignore) return;
      if (!error && data) setProfile(data);
      else setProfile(null);
    })();
    return () => {
      ignore = true;
    };
  }, [user]);

  const startGuestSession = useCallback(() => {
    startGuest();
    setIsGuest(true);
  }, []);

  const endGuestSession = useCallback(() => {
    endGuest();
    setIsGuest(false);
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    endGuest();
    setIsGuest(false);
    setProfile(null);
    setUser(null);
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isGuest,
        startGuestSession,
        endGuestSession,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
