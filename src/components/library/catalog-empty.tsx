"use client";

import { BookPlus, FolderSearch, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type CatalogEmptyProps = {
  reason: "no-books" | "no-matches";
  onScan: () => void;
  onOpenSettings: () => void;
  onClearFilters?: () => void;
  scanning?: boolean;
};

export function CatalogEmpty({
  reason,
  onScan,
  onOpenSettings,
  onClearFilters,
  scanning,
}: CatalogEmptyProps) {
  if (reason === "no-matches") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-rule-strong bg-paper-raised/60 px-6 py-14 text-center">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-paper-sunk">
          <FolderSearch className="h-5 w-5 text-ink-muted" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="font-display text-lg font-medium text-ink">No matches</p>
          <p className="max-w-sm text-sm text-ink-muted">
            Try a different search term or clear your filters to see your full library.
          </p>
        </div>
        {onClearFilters ? (
          <Button variant="outline" onClick={onClearFilters} className="mt-2">
            Clear filters
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-rule-strong bg-paper-raised/60 px-6 py-16 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-accent-soft text-accent-ink">
        <BookPlus className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="font-display text-xl font-medium text-ink">Your shelf is empty</p>
        <p className="max-w-md text-sm text-ink-muted">
          Point Kirjasto at a folder containing EPUB files, then run a scan to build your catalog.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button onClick={onScan} disabled={scanning}>
          <RefreshCw
            className={scanning ? "h-4 w-4 animate-spin" : "h-4 w-4"}
            aria-hidden="true"
          />
          {scanning ? "Scanning..." : "Scan now"}
        </Button>
        <Button variant="outline" onClick={onOpenSettings}>
          Choose folder
        </Button>
      </div>
    </div>
  );
}
