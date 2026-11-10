"use client";

import { LayoutGrid, List, ListFilter } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const filtered = visibleCount !== totalCount;
  const activeCount = (author ? 1 : 0) + (readStatus !== "all" ? 1 : 0);
  const countLabel = filteredCountLabel(visibleCount, totalCount, filtered);

  useEffect(() => {
    if (!open) return;

    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (target instanceof Element && target.closest("[data-radix-popper-content-wrapper]")) {
        return;
      }
      if (rootRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 sm:hidden">
        <Button
          type="button"
          variant={open || activeCount > 0 ? "secondary" : "outline"}
          className="h-11 shrink-0 rounded-full px-4"
          aria-expanded={open}
          aria-controls="catalog-filters-panel"
          aria-label={copy.filters.menuAria}
          onClick={() => setOpen((current) => !current)}
        >
          <ListFilter className="h-4 w-4" aria-hidden="true" />
          {copy.filters.menu}
          {activeCount > 0 ? (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-medium tabular-nums text-white">
              {activeCount}
            </span>
          ) : null}
        </Button>
        <ViewModeSwitch
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
          className="ml-auto shrink-0"
        />
        {/* Own row on phones so the count never truncates. */}
        <p className="order-last w-full text-xs text-ink-muted" aria-live="polite">
          <span className="font-medium tabular-nums text-ink-soft">{countLabel}</span>
        </p>
      </div>

      <div
        id="catalog-filters-panel"
        className={cn(
          open
            ? "mt-3 flex flex-col gap-3 rounded-2xl border border-rule bg-paper-raised p-4 shadow-raised"
            : "hidden",
          "sm:mt-0 sm:flex sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-5 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none",
        )}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <FilterSelect
            widthClass="sm:w-[220px]"
            label={copy.filters.author}
            ariaLabel={copy.filters.authorAria}
            value={author || "__all"}
            onValueChange={(value) => onAuthorChange(value === "__all" ? "" : value)}
            options={[
              { value: "__all", label: copy.filters.allAuthors },
              ...authors.map((item) => ({ value: item, label: item })),
            ]}
          />
          <FilterSelect
            widthClass="sm:w-[170px]"
            label={copy.filters.readStatus}
            ariaLabel={copy.filters.readStatusAria}
            value={readStatus}
            onValueChange={(value) => onReadStatusChange(value as ReadStatusFilter)}
            options={[
              { value: "all", label: copy.filters.allBooks },
              { value: "read", label: copy.filters.read },
              { value: "unread", label: copy.filters.unread },
            ]}
          />
          <FilterSelect
            widthClass="sm:w-[170px]"
            label={copy.filters.sort}
            ariaLabel={copy.filters.sortAria}
            value={sort}
            onValueChange={(value) => onSortChange(value as SortMode)}
            options={[
              { value: "recent", label: copy.filters.recent },
              { value: "title", label: copy.filters.title },
              { value: "series", label: copy.filters.series },
              { value: "author", label: copy.filters.author },
            ]}
          />
          <p className="hidden text-xs text-ink-muted sm:block" aria-live="polite">
            <span className="font-medium tabular-nums text-ink-soft">{countLabel}</span>
          </p>
        </div>
        <ViewModeSwitch
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
          className="hidden sm:flex"
        />
      </div>
    </div>
  );
}

function FilterSelect({
  widthClass,
  label,
  ariaLabel,
  value,
  onValueChange,
  options,
}: {
  widthClass: string;
  label: string;
  ariaLabel: string;
  value: string;
  onValueChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5", widthClass)}>
      <span className="text-[11px] font-medium text-ink-muted sm:sr-only">{label}</span>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger aria-label={ariaLabel} className="rounded-full">
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

function ViewModeSwitch({
  viewMode,
  onViewModeChange,
  className,
}: {
  viewMode: ViewMode;
  onViewModeChange: (value: ViewMode) => void;
  className?: string;
}) {
  return (
    <fieldset
      className={cn(
        "flex items-center gap-1 rounded-full border border-rule bg-paper-raised p-1",
        className,
      )}
    >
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
      aria-label={label}
      title={label}
      className={cn(
        "h-11 min-w-11 gap-1.5 rounded-full px-2.5 text-xs sm:h-8 sm:min-w-0",
        active ? "bg-paper-sunk text-ink hover:bg-paper-sunk" : "text-ink-muted",
      )}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}
