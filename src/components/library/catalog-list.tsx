"use client";

import Link from "next/link";
import { copy } from "@/lib/copy";
import { formatPercent } from "@/lib/format";
import { stripReadingOrderPrefix } from "@/lib/title";
import { cn } from "@/lib/utils";
import type { CatalogBook } from "./types";

type CatalogListProps = {
  books: CatalogBook[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
};

export function CatalogList({ books, selectedIds, onToggle }: CatalogListProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-rule bg-paper-raised">
      <ul>
        {books.map((book) => {
          const title = stripReadingOrderPrefix(book.title);
          const checked = selectedIds.has(book.id);
          const series = book.seriesName
            ? `${book.seriesName}${book.seriesIndex ? ` ${book.seriesIndex}` : ""}`
            : null;
          const pct = formatPercent(book.progress?.percentage ?? null);

          return (
            <li
              key={book.id}
              className={cn(
                "flex items-center gap-2 border-b border-rule px-2.5 last:border-b-0 sm:gap-3 sm:px-3",
                checked && "bg-accent-soft/50",
              )}
            >
              <input
                type="checkbox"
                className="h-4 w-4 shrink-0 rounded border-rule accent-accent"
                checked={checked}
                onChange={() => onToggle(book.id)}
                aria-label={`${copy.book.selectBook}: ${title}`}
              />
              <Link
                href={`/book/${book.id}`}
                className="flex min-w-0 flex-1 items-center gap-2 py-2 sm:gap-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{title}</span>
                  <span className="block truncate text-xs text-ink-muted">{book.author}</span>
                </span>
                {series ? (
                  <span className="hidden min-w-0 max-w-[14rem] truncate text-xs text-ink-subtle md:block">
                    {series}
                  </span>
                ) : null}
                {book.isRead ? (
                  <span className="shrink-0 text-[11px] font-medium text-success-ink">
                    {copy.book.read}
                  </span>
                ) : pct ? (
                  <span className="shrink-0 text-[11px] tabular-nums text-ink-muted">{pct}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
