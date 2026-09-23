"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export function LoginPage() {
  const { signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-4 text-ink">
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-rule bg-paper-raised p-8 shadow-paper">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">
            Libris
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Your library</h1>
          <p className="text-sm text-ink-muted">
            Sign in with Google to browse and read your EPUB collection.
          </p>
        </div>

        {error ? (
          <p className="rounded-md border border-rule bg-paper-sunk px-3 py-2 text-sm text-ink-soft">
            {error}
          </p>
        ) : null}

        <Button className="w-full" onClick={() => void handleSignIn()} disabled={loading}>
          {loading ? "Signing in..." : "Sign in with Google"}
        </Button>
      </div>
    </main>
  );
}
