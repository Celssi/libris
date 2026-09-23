"use client";

import { memo } from "react";
import { BookCard } from "./book-card";
import type { CatalogBook, ViewMode } from "./types";

type CatalogGridProps = {
  books: CatalogBook[];
  view: ViewMode;
  onClearProgress?: (bookId: string) => void;
  clearingProgressId?: string | null;
  onToggleRead?: (bookId: string, isRead: boolean) => void;
  readToggleLoadingId?: string | null;
  onShowInfo?: (book: CatalogBook) => void;
  infoLoadingId?: string | null;
};

export const CatalogGrid = memo(function CatalogGrid({
  books,
  view,
  onClearProgress,
  clearingProgressId,
  onToggleRead,
  readToggleLoadingId,
  onShowInfo,
  infoLoadingId,
}: CatalogGridProps) {
  if (view === "list") {
    return (
      <div className="flex flex-col gap-2">
        {books.map((book) => (
          <BookCard
            key={book.id}
            book={book}
            view="list"
            onClearProgress={onClearProgress}
            clearingProgress={clearingProgressId === book.id}
            onToggleRead={onToggleRead}
            readToggleLoading={readToggleLoadingId === book.id}
            onShowInfo={onShowInfo}
            infoLoading={infoLoadingId === book.id}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid items-start gap-x-4 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(148px,1fr))] sm:[grid-template-columns:repeat(auto-fill,minmax(168px,1fr))] xl:[grid-template-columns:repeat(auto-fill,minmax(188px,1fr))]">
      {books.map((book) => (
        <BookCard
          key={book.id}
          book={book}
          view="grid"
          onClearProgress={onClearProgress}
          clearingProgress={clearingProgressId === book.id}
          onToggleRead={onToggleRead}
          readToggleLoading={readToggleLoadingId === book.id}
          onShowInfo={onShowInfo}
          infoLoading={infoLoadingId === book.id}
        />
      ))}
    </div>
  );
});
