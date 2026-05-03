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
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-[220px]">
          <Select
            value={author || "__all"}
            onValueChange={(value) => onAuthorChange(value === "__all" ? "" : value)}
          >
            <SelectTrigger aria-label="Filter by author">
              <SelectValue placeholder="All authors" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All authors</SelectItem>
              {authors.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-[180px]">
          <Select
            value={readStatus}
            onValueChange={(value) => onReadStatusChange(value as ReadStatusFilter)}
          >
            <SelectTrigger aria-label="Filter by read status">
              <SelectValue placeholder="Read status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All books</SelectItem>
              <SelectItem value="read">Read</SelectItem>
              <SelectItem value="unread">Unread</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-[180px]">
          <Select value={sort} onValueChange={(value) => onSortChange(value as SortMode)}>
            <SelectTrigger aria-label="Sort order">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recently read</SelectItem>
              <SelectItem value="title">Title A-Z</SelectItem>
              <SelectItem value="series">Series</SelectItem>
              <SelectItem value="author">Default</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-ink-muted">
          <span className="font-medium text-ink-soft tabular-nums">{visibleCount}</span>{" "}
          {filtered ? (
            <>
              of <span className="tabular-nums">{totalCount}</span>{" "}
            </>
          ) : null}
          {visibleCount === 1 ? "book" : "books"}
        </p>
      </div>

      <div
        role="group"
        aria-label="View mode"
        className="flex items-center gap-1 rounded-lg border border-rule bg-paper-raised p-1"
      >
        <ViewToggle
          active={viewMode === "grid"}
          onClick={() => onViewModeChange("grid")}
          icon={<LayoutGrid className="h-4 w-4" aria-hidden="true" />}
          label="Grid"
        />
        <ViewToggle
          active={viewMode === "list"}
          onClick={() => onViewModeChange("list")}
          icon={<List className="h-4 w-4" aria-hidden="true" />}
          label="List"
        />
      </div>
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
        "h-8 gap-1.5 rounded-md px-2.5 text-xs",
        active ? "bg-paper-sunk text-ink hover:bg-paper-sunk" : "text-ink-muted",
      )}
    >
      {icon}
      <span>{label}</span>
    </Button>
  );
}
