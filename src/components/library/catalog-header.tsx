"use client";

import { RefreshCw, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type CatalogHeaderProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onScan: () => void;
  scanning: boolean;
  onOpenMobileNav?: () => void;
  onOpenSettings: () => void;
};

export function CatalogHeader({
  search,
  onSearchChange,
  onScan,
  scanning,
  onOpenSettings,
}: CatalogHeaderProps) {
  return (
    <div
      className="sticky top-0 z-20 border-b border-rule bg-paper/85 px-5 py-4 backdrop-blur md:px-8"
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 lg:hidden">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-accent text-white">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="font-display text-sm font-semibold tracking-tight text-ink">
            Kirjasto
          </p>
        </div>

        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search title, author, series, or folder..."
            aria-label="Search library"
            className="!pl-10"
          />
        </div>

        <Button
          onClick={onScan}
          disabled={scanning}
          aria-label="Scan library"
          className="hidden sm:inline-flex"
        >
          <RefreshCw
            className={cn("h-4 w-4", scanning && "animate-spin")}
            aria-hidden="true"
          />
          {scanning ? "Scanning..." : "Scan library"}
        </Button>

        <Button
          onClick={onScan}
          disabled={scanning}
          size="icon"
          aria-label="Scan library"
          className="sm:hidden"
        >
          <RefreshCw
            className={cn("h-4 w-4", scanning && "animate-spin")}
            aria-hidden="true"
          />
        </Button>

        <Button
          variant="outline"
          onClick={onOpenSettings}
          className="hidden md:inline-flex"
        >
          Settings
        </Button>
      </div>
    </div>
  );
}
