"use client";

import { BookCard } from "./book-card";
import type { CatalogBook, ViewMode } from "./types";

type CatalogGridProps = {
  books: CatalogBook[];
  view: ViewMode;
  onClearProgress?: (bookId: string) => void;
  clearingProgressId?: string | null;
  onShowInfo?: (book: CatalogBook) => void;
  infoLoadingId?: string | null;
};

export function CatalogGrid({
  books,
  view,
  onClearProgress,
  clearingProgressId,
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
            onShowInfo={onShowInfo}
            infoLoading={infoLoadingId === book.id}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(190px,1fr))] xl:[grid-template-columns:repeat(auto-fill,minmax(210px,1fr))]">
      {books.map((book) => (
        <BookCard
          key={book.id}
          book={book}
          view="grid"
          onClearProgress={onClearProgress}
          clearingProgress={clearingProgressId === book.id}
          onShowInfo={onShowInfo}
          infoLoading={infoLoadingId === book.id}
        />
      ))}
    </div>
  );
}
