"use client";

import { BookOpen, BookPlus, FolderSearch, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";

type CatalogEmptyProps = {
  reason: "no-books" | "no-matches" | "no-progress";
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
      <EmptyFrame
        icon={<FolderSearch className="h-5 w-5 text-ink-muted" aria-hidden="true" />}
        title={copy.empty.noMatchesTitle}
        lead={copy.empty.noMatchesLead}
      >
        {onClearFilters ? (
          <Button variant="outline" onClick={onClearFilters} className="mt-1">
            {copy.empty.clearFilters}
          </Button>
        ) : null}
      </EmptyFrame>
    );
  }

  if (reason === "no-progress") {
    return (
      <EmptyFrame
        icon={<BookOpen className="h-5 w-5 text-ink-muted" aria-hidden="true" />}
        title={copy.empty.noProgressTitle}
        lead={copy.empty.noProgressLead}
      />
    );
  }

  return (
    <EmptyFrame
      icon={<BookPlus className="h-5 w-5" aria-hidden="true" />}
      iconTone="accent"
      title={copy.empty.emptyTitle}
      lead={copy.empty.emptyLead}
    >
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button onClick={onScan} disabled={scanning}>
          <RefreshCw className={scanning ? "h-4 w-4 animate-spin" : "h-4 w-4"} aria-hidden="true" />
          {scanning ? copy.library.scanning : copy.empty.scanNow}
        </Button>
        <Button variant="outline" onClick={onOpenSettings}>
          {copy.nav.settings}
        </Button>
      </div>
    </EmptyFrame>
  );
}

function EmptyFrame({
  icon,
  iconTone = "muted",
  title,
  lead,
  children,
}: {
  icon: React.ReactNode;
  iconTone?: "muted" | "accent";
  title: string;
  lead: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-rule-strong bg-paper-raised/50 px-6 py-16 text-center">
      <div
        className={
          iconTone === "accent"
            ? "grid h-12 w-12 place-items-center rounded-full bg-accent-soft text-accent-ink"
            : "grid h-12 w-12 place-items-center rounded-full bg-paper-sunk"
        }
      >
        {icon}
      </div>
      <div className="space-y-1">
        <p className="font-display text-xl font-medium text-ink">{title}</p>
        <p className="max-w-sm text-sm text-ink-muted">{lead}</p>
      </div>
      {children}
    </div>
  );
}
