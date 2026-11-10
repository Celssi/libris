"use client";

import { RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";

type CatalogHeaderProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onScan: () => void;
  scanning: boolean;
};

export function CatalogHeader({ search, onSearchChange, onScan, scanning }: CatalogHeaderProps) {
  return (
    <div className="sticky top-0 z-20 border-b border-rule/80 bg-paper/80 px-5 py-5 backdrop-blur-xl md:px-10 md:py-6">
      <div className="mx-auto flex w-full items-center gap-4">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={copy.library.searchPlaceholder}
            aria-label={copy.library.searchLabel}
            className="!h-11 !rounded-full !pl-10"
          />
        </div>

        <Button
          onClick={onScan}
          disabled={scanning}
          aria-label={copy.library.scanAria}
          className="hidden sm:inline-flex"
        >
          <RefreshCw className={cn("h-4 w-4", scanning && "animate-spin")} aria-hidden="true" />
          {scanning ? copy.library.scanning : copy.library.scan}
        </Button>

        <Button
          onClick={onScan}
          disabled={scanning}
          size="icon"
          aria-label={copy.library.scanAria}
          className="h-11 w-11 sm:hidden"
        >
          <RefreshCw className={cn("h-4 w-4", scanning && "animate-spin")} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
