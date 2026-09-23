"use client";

import type { ReactNode } from "react";
import { LoginPage } from "@/components/login-page";
import { useAuth } from "@/context/AuthContext";
import { copy } from "@/lib/copy";

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading, isAllowedUser } = useAuth();

  if (loading) {
    return (
      <main className="grid min-h-dvh place-items-center bg-paper px-4 text-ink">
        <div className="flex items-center gap-3 rounded-2xl border border-rule bg-paper-raised px-5 py-4 text-sm text-ink-soft shadow-paper">
          <span className="inline-block h-2 w-2 animate-pulse-soft rounded-full bg-accent" />
          {copy.auth.opening}
        </div>
      </main>
    );
  }

  if (!user || !isAllowedUser(user.email)) {
    return <LoginPage />;
  }

  return children;
}
