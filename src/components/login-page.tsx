"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { copy } from "@/lib/copy";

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
      setError(err instanceof Error ? err.message : copy.auth.signInFailed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-paper px-6 text-ink">
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            "radial-gradient(circle at 20% 15%, var(--color-accent-soft) 0%, transparent 42%), radial-gradient(circle at 85% 80%, var(--color-paper-sunk) 0%, transparent 40%)",
        }}
      />
      <div className="relative w-full max-w-md space-y-10 rounded-3xl border border-rule bg-paper-raised/90 p-10 shadow-raised backdrop-blur">
        <div className="space-y-4">
          <Image
            src="/icons/icon-192.png"
            alt=""
            width={48}
            height={48}
            className="h-12 w-12 rounded-2xl shadow-paper"
          />
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
            {copy.brand.name}
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {copy.auth.heading}
          </h1>
          <p className="text-sm leading-relaxed text-ink-muted">{copy.auth.lead}</p>
        </div>

        {error ? (
          <p className="rounded-xl border border-rule bg-paper-sunk px-3 py-2 text-sm text-ink-soft">
            {error}
          </p>
        ) : null}

        <Button className="w-full" size="lg" onClick={() => void handleSignIn()} disabled={loading}>
          {loading ? copy.auth.signingIn : copy.auth.signIn}
        </Button>
      </div>
    </main>
  );
}
