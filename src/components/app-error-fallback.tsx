"use client";

import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";

type AppErrorFallbackProps = {
  onReload?: () => void;
};

export function AppErrorFallback({ onReload }: AppErrorFallbackProps) {
  const reload = () => {
    if (onReload) {
      onReload();
      return;
    }
    window.location.reload();
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-4 text-ink">
      <div className="w-full max-w-md space-y-5 rounded-2xl border border-rule bg-paper-raised px-6 py-8 text-center shadow-paper">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold text-ink">{copy.error.title}</h1>
          <p className="text-sm leading-relaxed text-ink-muted">{copy.error.lead}</p>
        </div>
        <Button type="button" onClick={reload}>
          {copy.error.reload}
        </Button>
      </div>
    </main>
  );
}
