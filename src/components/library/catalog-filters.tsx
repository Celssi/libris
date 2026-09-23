"use client";

import { LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { copy, filteredCountLabel } from "@/lib/copy";
import { cn } from "@/lib/utils";
import type { ReadStatusFilter, SortMode, ViewMode } from "./types";

type CatalogFiltersProps = {
  author: string;
  authors: string[];
  onAuthorChange: (value: string) => void;
  readStatus: ReadStatusFilter;
  onReadStatusChange: (value: ReadStatusFilter) => void;
  sort: SortMode;
  onSortChange: (value: SortMode) => void;
  viewMode: ViewMode;
  onViewModeChange: (value: ViewMode) => void;
  totalCount: number;
  visibleCount: number;
};

export function CatalogFilters({
  author,
  authors,
  onAuthorChange,
  readStatus,
  onReadStatusChange,
  sort,
  onSortChange,
  viewMode,
  onViewModeChange,
  totalCount,
  visibleCount,
}: CatalogFiltersProps) {
  const filtered = visibleCount !== totalCount;

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-[220px]">
          <Select
            value={author || "__all"}
            onValueChange={(value) => onAuthorChange(value === "__all" ? "" : value)}
          >
            <SelectTrigger aria-label={copy.filters.authorAria} className="rounded-full">
              <SelectValue placeholder={copy.filters.allAuthors} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">{copy.filters.allAuthors}</SelectItem>
              {authors.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-[calc(50%-0.25rem)] sm:w-[170px]">
          <Select
            value={readStatus}
            onValueChange={(value) => onReadStatusChange(value as ReadStatusFilter)}
          >
            <SelectTrigger aria-label={copy.filters.readStatusAria} className="rounded-full">
              <SelectValue placeholder={copy.filters.readStatus} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{copy.filters.allBooks}</SelectItem>
              <SelectItem value="read">{copy.filters.read}</SelectItem>
              <SelectItem value="unread">{copy.filters.unread}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-[calc(50%-0.25rem)] sm:w-[170px]">
          <Select value={sort} onValueChange={(value) => onSortChange(value as SortMode)}>
            <SelectTrigger aria-label={copy.filters.sortAria} className="rounded-full">
              <SelectValue placeholder={copy.filters.sort} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">{copy.filters.recent}</SelectItem>
              <SelectItem value="title">{copy.filters.title}</SelectItem>
              <SelectItem value="series">{copy.filters.series}</SelectItem>
              <SelectItem value="author">{copy.filters.author}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-ink-muted">
          <span className="font-medium tabular-nums text-ink-soft">
            {filteredCountLabel(visibleCount, totalCount, filtered)}
          </span>
        </p>
      </div>

      <fieldset className="flex items-center gap-1 self-end rounded-full border border-rule bg-paper-raised p-1">
        <legend className="sr-only">{copy.filters.viewMode}</legend>
        <ViewToggle
          active={viewMode === "grid"}
          onClick={() => onViewModeChange("grid")}
          icon={<LayoutGrid className="h-4 w-4" aria-hidden="true" />}
          label={copy.filters.grid}
        />
        <ViewToggle
          active={viewMode === "list"}
          onClick={() => onViewModeChange("list")}
          icon={<List className="h-4 w-4" aria-hidden="true" />}
          label={copy.filters.list}
        />
      </fieldset>
    </div>
  );
}

function ViewToggle({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-8 gap-1.5 rounded-full px-2.5 text-xs",
        active ? "bg-paper-sunk text-ink hover:bg-paper-sunk" : "text-ink-muted",
      )}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}
