"use client";

import { memo, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { BookCover } from "@/components/book-cover";
import { copy } from "@/lib/copy";
import { formatPercent } from "@/lib/format";
import { downloadAuthenticatedFile } from "@/lib/api";
import { stripReadingOrderPrefix } from "@/lib/title";
import { cn } from "@/lib/utils";
import { BookActionsMenu } from "./book-actions-menu";
import type { CatalogBook, ViewMode } from "./types";

type BookCardProps = {
  book: CatalogBook;
  view: ViewMode;
  onClearProgress?: (bookId: string) => void;
  clearingProgress?: boolean;
  onToggleRead?: (bookId: string, isRead: boolean) => void;
  readToggleLoading?: boolean;
  onShowInfo?: (book: CatalogBook) => void;
  infoLoading?: boolean;
};

type BookCardViewProps = {
  book: CatalogBook;
  displayTitle: string;
  series: string | null;
  hasProgress: boolean;
  pct: ReturnType<typeof formatPercent>;
  bar: number;
  menu: ReactNode;
};

function coverLinkLabel(title: string, isRead: boolean, pct: string | null) {
  const state = isRead ? copy.book.read : pct ? `${pct} luettu` : null;
  return state ? `${copy.book.open}: ${title} (${state})` : `${copy.book.open}: ${title}`;
}

function BookListCard({
  book,
  displayTitle,
  series,
  hasProgress,
  pct,
  bar,
  menu,
}: BookCardViewProps) {
  return (
    <article className="group relative flex items-center gap-3 rounded-2xl border border-rule bg-paper-raised p-3 shadow-paper transition-[border-color,transform,box-shadow] hover:-translate-y-px hover:border-accent/35 hover:shadow-raised sm:gap-5 sm:p-4">
      <Link
        href={`/book/${book.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:gap-4"
      >
        <div className="w-12 shrink-0 sm:w-14">
          <BookCover
            title={displayTitle}
            author={book.author}
            bookId={book.id}
            cacheKey={book.mtimeMs}
            size="sm"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="truncate font-display text-base font-medium leading-tight text-ink">
              {displayTitle}
            </h3>
            {book.isRead ? (
              <span className="shrink-0 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-semibold text-success-ink">
                {copy.book.read}
              </span>
            ) : null}
          </div>
          <p className="truncate text-sm text-ink-muted">{book.author}</p>
          {series ? <p className="truncate text-xs text-ink-subtle">{series}</p> : null}
          {hasProgress ? (
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex h-1.5 flex-1 overflow-hidden rounded-full bg-paper-sunk">
                <span className="h-full rounded-full bg-accent" style={{ width: `${bar}%` }} />
              </span>
              <span className="text-xs tabular-nums text-ink-muted">
                {pct ?? copy.book.inProgress}
              </span>
            </div>
          ) : null}
        </div>
      </Link>
      {menu}
    </article>
  );
}

function BookGridCard({ book, displayTitle, hasProgress, pct, bar, menu }: BookCardViewProps) {
  return (
    <article className="group relative flex flex-col [content-visibility:auto] [contain-intrinsic-size:auto_280px]">
      {/* The cover repeats the title link below for pointer users; it is
          named but skipped in the tab order to avoid two stops per book. */}
      <Link
        href={`/book/${book.id}`}
        aria-label={coverLinkLabel(displayTitle, book.isRead, pct)}
        tabIndex={-1}
        className="flex flex-col rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <div className="relative overflow-hidden rounded-2xl shadow-raised transition-transform group-hover:-translate-y-1">
          <BookCover
            title={displayTitle}
            author={book.author}
            bookId={book.id}
            cacheKey={book.mtimeMs}
          />
          {hasProgress ? (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-paper-raised/92 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-accent-ink shadow-paper backdrop-blur">
              {pct ?? copy.book.reading}
            </span>
          ) : null}
          {book.isRead ? (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-success-soft/95 px-2 py-0.5 text-[11px] font-semibold text-success-ink shadow-paper">
              {copy.book.read}
            </span>
          ) : null}
          {hasProgress ? (
            <span className="absolute inset-x-0 bottom-0 h-1 bg-black/20">
              <span className="block h-full bg-accent" style={{ width: `${bar}%` }} />
            </span>
          ) : null}
        </div>
      </Link>
      <div className="mt-3 flex items-start gap-2 px-0.5">
        <Link
          href={`/book/${book.id}`}
          className="min-w-0 flex-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          <h3
            className={cn(
              "font-display text-[15px] font-medium leading-snug text-ink line-clamp-2",
            )}
            title={displayTitle}
          >
            {displayTitle}
          </h3>
          <p className="mt-1 truncate text-sm text-ink-muted" title={book.author}>
            {book.author}
          </p>
        </Link>
        {menu}
      </div>
    </article>
  );
}

export const BookCard = memo(function BookCard({
  book,
  view,
  onClearProgress,
  clearingProgress = false,
  onToggleRead,
  readToggleLoading = false,
  onShowInfo,
  infoLoading = false,
}: BookCardProps) {
  const displayTitle = stripReadingOrderPrefix(book.title);
  const hasProgress = book.progress !== null;
  const [downloading, setDownloading] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const pct = formatPercent(book.progress?.percentage ?? null);
  const bar = Math.min(100, Math.max(4, (book.progress?.percentage ?? 0) * 100));
  const series = book.seriesName
    ? `${book.seriesName}${book.seriesIndex ? ` · ${book.seriesIndex}` : ""}`
    : null;

  const handleDownload = async (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setDownloading(true);
    try {
      await downloadAuthenticatedFile(
        `/api/library/book/${book.id}/content?download=1`,
        `${displayTitle}.epub`,
      );
    } finally {
      setDownloading(false);
    }
  };

  const menu = (
    <BookActionsMenu
      book={book}
      open={actionsOpen}
      onToggle={() => setActionsOpen((open) => !open)}
      onClose={() => setActionsOpen(false)}
      onClearProgress={onClearProgress}
      clearingProgress={clearingProgress}
      onToggleRead={onToggleRead}
      readToggleLoading={readToggleLoading}
      onShowInfo={onShowInfo}
      infoLoading={infoLoading}
      onDownload={(event) => void handleDownload(event)}
      downloading={downloading}
    />
  );

  const viewProps: BookCardViewProps = {
    book,
    displayTitle,
    series,
    hasProgress,
    pct,
    bar,
    menu,
  };

  if (view === "list") {
    return <BookListCard {...viewProps} />;
  }

  return <BookGridCard {...viewProps} />;
});
