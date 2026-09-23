"use client";

import { memo, useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Download,
  Info,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BookCover } from "@/components/book-cover";
import { downloadAuthenticatedFile } from "@/lib/api";
import { stripReadingOrderPrefix } from "@/lib/title";
import { cn } from "@/lib/utils";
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

function formatProgressPercent(value: number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const pct = Math.round(value * 100);
  if (Number.isNaN(pct)) return null;
  return `${pct}%`;
}

function formatUpdatedAt(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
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
  const seriesDisplay = book.seriesName
    ? `${book.seriesName}${book.seriesIndex ? ` · ${book.seriesIndex}` : ""}`
    : "-";
  const hasProgress = book.progress !== null;
  const [downloading, setDownloading] = useState(false);
  const pct = formatProgressPercent(book.progress?.percentage ?? null);
  const updated = formatUpdatedAt(book.progress?.updatedAt ?? null);
  const [actionsOpen, setActionsOpen] = useState(false);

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

  if (view === "list") {
    return (
      <Link
        href={`/book/${book.id}`}
        className="group flex items-center gap-4 rounded-lg border border-rule bg-paper-raised p-3 shadow-paper transition-[border-color,transform,box-shadow] hover:-translate-y-[1px] hover:border-accent/40 hover:shadow-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      >
        <div className="w-14 shrink-0">
          <BookCover
            title={displayTitle}
            author={book.author}
            bookId={book.id}
            cacheKey={book.mtimeMs}
            size="sm"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-display text-base font-medium leading-tight text-ink">
              {displayTitle}
            </h3>
            {book.isRead ? (
              <Badge variant="success" className="shrink-0">
                Read
              </Badge>
            ) : null}
            <Badge variant="outline" className="shrink-0">
              Series {seriesDisplay}
            </Badge>
          </div>
          <p className="truncate text-sm text-ink-muted">{book.author}</p>
          {hasProgress ? (
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <span className="inline-flex h-1.5 w-24 overflow-hidden rounded-full bg-paper-sunk">
                <span
                  className="h-full bg-accent"
                  style={{
                    width: `${Math.min(100, Math.max(3, (book.progress?.percentage ?? 0) * 100))}%`,
                  }}
                />
              </span>
              <span className="tabular-nums">{pct ?? "In progress"}</span>
              {updated ? <span>· {updated}</span> : null}
              {onClearProgress ? (
                <button
                  type="button"
                  className="ml-2 inline-flex min-h-9 items-center rounded-md px-2 py-1.5 font-medium text-ink-subtle hover:bg-paper-sunk hover:text-ink"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onClearProgress(book.id);
                  }}
                  disabled={clearingProgress}
                >
                  {clearingProgress ? "Removing..." : "Remove"}
                </button>
              ) : null}
              {onShowInfo ? (
                <button
                  type="button"
                  className="ml-1 inline-flex min-h-9 items-center gap-1 rounded-md px-2 py-1.5 font-medium text-ink-subtle hover:bg-paper-sunk hover:text-ink"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onShowInfo(book);
                  }}
                  disabled={infoLoading}
                >
                  <Info className="h-3 w-3" aria-hidden="true" />
                  {infoLoading ? "Loading..." : "Info"}
                </button>
              ) : null}
              {onToggleRead ? (
                <button
                  type="button"
                  className="ml-1 inline-flex min-h-9 items-center gap-1 rounded-md px-2 py-1.5 font-medium text-ink-subtle hover:bg-paper-sunk hover:text-ink"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onToggleRead(book.id, !book.isRead);
                  }}
                  disabled={readToggleLoading}
                >
                  {book.isRead ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Circle className="h-3 w-3" aria-hidden="true" />
                  )}
                  {readToggleLoading ? "Saving..." : book.isRead ? "Mark unread" : "Mark read"}
                </button>
              ) : null}
              <button
                type="button"
                className="ml-1 inline-flex min-h-9 items-center gap-1 rounded-md px-2 py-1.5 font-medium text-ink-subtle hover:bg-paper-sunk hover:text-ink"
                onClick={(event) => void handleDownload(event)}
                disabled={downloading}
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                {downloading ? "Downloading..." : "Download"}
              </button>
            </div>
          ) : onShowInfo ? (
            <div className="text-xs text-ink-muted">
              <button
                type="button"
                className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 py-1.5 font-medium text-ink-subtle hover:bg-paper-sunk hover:text-ink"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onShowInfo(book);
                }}
                disabled={infoLoading}
              >
                <Info className="h-3 w-3" aria-hidden="true" />
                {infoLoading ? "Loading..." : "Info"}
              </button>
              {onToggleRead ? (
                <button
                  type="button"
                  className="ml-1 inline-flex min-h-9 items-center gap-1 rounded-md px-2 py-1.5 font-medium text-ink-subtle hover:bg-paper-sunk hover:text-ink"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onToggleRead(book.id, !book.isRead);
                  }}
                  disabled={readToggleLoading}
                >
                  {book.isRead ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Circle className="h-3 w-3" aria-hidden="true" />
                  )}
                  {readToggleLoading ? "Saving..." : book.isRead ? "Mark unread" : "Mark read"}
                </button>
              ) : null}
              <button
                type="button"
                className="ml-1 inline-flex min-h-9 items-center gap-1 rounded-md px-2 py-1.5 font-medium text-ink-subtle hover:bg-paper-sunk hover:text-ink"
                onClick={(event) => void handleDownload(event)}
                disabled={downloading}
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                {downloading ? "Downloading..." : "Download"}
              </button>
            </div>
          ) : null}
        </div>
        <ArrowRight
          className="h-4 w-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
          aria-hidden="true"
        />
      </Link>
    );
  }

  return (
    <Link
      href={`/book/${book.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-rule bg-paper-raised shadow-paper transition-[border-color,transform,box-shadow] hover:-translate-y-1 hover:border-accent/40 hover:shadow-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
    >
      <div className="relative flex justify-center px-5 pt-5">
        <div className="w-28 sm:w-32">
          <BookCover
            title={displayTitle}
            author={book.author}
            bookId={book.id}
            cacheKey={book.mtimeMs}
          />
        </div>
        {hasProgress ? (
          <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-ink shadow-paper">
            <BookOpen className="h-3 w-3" aria-hidden="true" />
            {pct ?? "Reading"}
          </span>
        ) : null}
        {book.isRead ? (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success-ink shadow-paper">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Read
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-3 pt-5">
        <div className="space-y-2 pb-4">
          <div className="min-h-[3rem]">
            <h3
              className={cn(
                "font-display text-base font-medium leading-snug text-ink line-clamp-2",
              )}
              title={displayTitle}
            >
              {displayTitle}
            </h3>
            <p className="mt-1 truncate text-sm text-ink-muted" title={book.author}>
              {book.author}
            </p>
          </div>

          <p className="text-xs text-ink-subtle">
            <span className="uppercase tracking-wider">Series</span>{" "}
            <span className="text-ink-muted">{seriesDisplay}</span>
          </p>
        </div>

        <div className="mt-auto space-y-3 border-t border-rule pt-3">
          {hasProgress ? (
            <div className="text-xs text-ink-muted">
              <span className="mb-1 inline-flex h-1.5 w-full overflow-hidden rounded-full bg-paper-sunk">
                <span
                  className="h-full bg-accent"
                  style={{
                    width: `${Math.min(100, Math.max(3, (book.progress?.percentage ?? 0) * 100))}%`,
                  }}
                />
              </span>
            </div>
          ) : (
            <span className="block text-xs text-ink-subtle">Not started</span>
          )}
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              className="flex min-h-9 w-full items-center justify-center rounded-md border border-rule bg-paper px-2 py-1.5 text-ink hover:bg-paper-sunk"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setActionsOpen((previous) => !previous);
              }}
              aria-label={actionsOpen ? "Hide actions" : "Show actions"}
            >
              {actionsOpen ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {actionsOpen ? (
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                {onShowInfo ? (
                  <button
                    type="button"
                    className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-md border border-rule bg-paper px-2 py-1.5 text-xs font-medium text-ink hover:bg-paper-sunk"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      onShowInfo(book);
                    }}
                    disabled={infoLoading}
                  >
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    {infoLoading ? "Loading..." : "Info"}
                  </button>
                ) : null}
                {hasProgress && onClearProgress ? (
                  <button
                    type="button"
                    className="inline-flex min-h-9 items-center whitespace-nowrap rounded-md border border-rule bg-paper px-2 py-1.5 text-xs font-medium text-ink hover:bg-paper-sunk"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      onClearProgress(book.id);
                    }}
                    disabled={clearingProgress}
                  >
                    {clearingProgress ? "Removing..." : "Remove"}
                  </button>
                ) : null}
                {onToggleRead ? (
                  <button
                    type="button"
                    className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-md border border-rule bg-paper px-2 py-1.5 text-xs font-medium text-ink hover:bg-paper-sunk"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      onToggleRead(book.id, !book.isRead);
                    }}
                    disabled={readToggleLoading}
                  >
                    {book.isRead ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {readToggleLoading ? "Saving..." : book.isRead ? "Mark unread" : "Mark read"}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-md border border-rule bg-paper px-2 py-1.5 text-xs font-medium text-ink hover:bg-paper-sunk"
                  onClick={(event) => void handleDownload(event)}
                  disabled={downloading}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {downloading ? "Downloading..." : "Download"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
});
