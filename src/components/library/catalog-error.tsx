"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";

type CatalogErrorProps = {
  message?: string | null;
  onRetry: () => void;
  retrying?: boolean;
};

export function CatalogError({ message, onRetry, retrying }: CatalogErrorProps) {
  return (
    <div className="flex flex-col items-center gap-5 rounded-2xl border border-dashed border-danger-ink/20 bg-danger-soft/40 px-8 py-20 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-danger-soft text-danger-ink">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <p className="font-display text-xl font-medium text-ink">{copy.library.catalogError}</p>
        <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
          {message || copy.library.catalogErrorLead}
        </p>
      </div>
      <Button type="button" onClick={onRetry} disabled={retrying}>
        <RefreshCw className={retrying ? "h-4 w-4 animate-spin" : "h-4 w-4"} aria-hidden="true" />
        {retrying ? copy.library.retrying : copy.library.retry}
      </Button>
    </div>
  );
}
