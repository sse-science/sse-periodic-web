"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { AuthStateResponse, UserProgressSummary } from "@/lib/types";

const EMPTY_PROGRESS: UserProgressSummary = {
  learnedZs: [],
  bookmarkedZs: [],
  masteredMnemonics: [],
  weakZs: [],
  totalXp: 0,
  quizzesCompleted: 0,
  bestAccuracy: 0,
};

interface AuthContextValue {
  auth: AuthStateResponse | null;
  loading: boolean;
  refreshAuth: () => Promise<AuthStateResponse | null>;
  logout: () => Promise<void>;
  toggleProgress: (
    kind: "learned" | "bookmarked" | "mnemonic",
    value: number | string
  ) => Promise<boolean>;
  setProgress: (next: UserProgressSummary) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const inflightRef = useRef<Promise<AuthStateResponse | null> | null>(null);

  const refreshAuth = useCallback(async (): Promise<AuthStateResponse | null> => {
    if (inflightRef.current) return inflightRef.current;

    const promise = (async () => {
      try {
        const res = await fetch("/api/auth/me", {
          cache: "no-store",
          credentials: "include",
        });
        if (!res.ok) return null;
        const data = (await res.json()) as AuthStateResponse;
        setAuth(data);
        return data;
      } catch {
        return null;
      } finally {
        setLoading(false);
        inflightRef.current = null;
      }
    })();

    inflightRef.current = promise;
    return promise;
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const setProgress = useCallback((next: UserProgressSummary) => {
    setAuth((prev) => (prev ? { ...prev, progress: next } : prev));
  }, []);

  const toggleProgress = useCallback(
    async (
      kind: "learned" | "bookmarked" | "mnemonic",
      value: number | string
    ): Promise<boolean> => {
      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind, value }),
        });
        if (!res.ok) return false;
        const j = (await res.json()) as { progress?: UserProgressSummary };
        if (j.progress) {
          setProgress(j.progress);
        }
        return true;
      } catch {
        return false;
      }
    },
    [setProgress]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    }).catch(() => {});
    setAuth((prev) =>
      prev
        ? {
            ...prev,
            loggedIn: false,
            user: null,
            isAdmin: false,
            progress: EMPTY_PROGRESS,
          }
        : null
    );
  }, []);

  return (
    <AuthContext.Provider
      value={{ auth, loading, refreshAuth, logout, toggleProgress, setProgress }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useScienceAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useScienceAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
