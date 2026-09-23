"use client";

import { memo, useMemo, useState } from "react";
import { BookCard } from "./book-card";
import { CatalogList } from "./catalog-list";
import { CatalogSelectionBar } from "./catalog-selection";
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
  onDeleteBooks?: (ids: string[]) => Promise<number>;
  deletingBooks?: boolean;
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
  onDeleteBooks,
  deletingBooks,
}: CatalogGridProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const visibleIds = useMemo(() => new Set(books.map((book) => book.id)), [books]);
  const selectedVisible = useMemo(() => {
    const next = new Set<string>();
    for (const id of selected) {
      if (visibleIds.has(id)) next.add(id);
    }
    return next;
  }, [selected, visibleIds]);

  const selectedCount = selectedVisible.size;
  const allSelected = books.length > 0 && selectedCount === books.length;

  const toggle = (id: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDelete = async (ids: string[]) => {
    const deleted = (await onDeleteBooks?.(ids)) ?? 0;
    if (deleted > 0) setSelected(new Set());
    return deleted;
  };

  return (
    <div className="space-y-3">
      <CatalogSelectionBar
        selectedCount={selectedCount}
        totalCount={books.length}
        allSelected={allSelected}
        deleting={deletingBooks}
        selectedIds={[...selectedVisible]}
        onToggleAll={() => setSelected(allSelected ? new Set() : new Set(visibleIds))}
        onClear={() => setSelected(new Set())}
        onDelete={handleDelete}
      />

      {view === "list" ? (
        <CatalogList books={books} selectedIds={selectedVisible} onToggle={toggle} />
      ) : (
        <div className="grid w-full items-start gap-x-3 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(min(100%,128px),1fr))] sm:gap-x-4 sm:gap-y-8 sm:[grid-template-columns:repeat(auto-fill,minmax(140px,1fr))] xl:[grid-template-columns:repeat(auto-fill,minmax(152px,1fr))]">
          {books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              view="grid"
              selected={selectedVisible.has(book.id)}
              onToggleSelect={toggle}
              onClearProgress={onClearProgress}
              clearingProgress={clearingProgressId === book.id}
              onToggleRead={onToggleRead}
              readToggleLoading={readToggleLoadingId === book.id}
              onShowInfo={onShowInfo}
              infoLoading={infoLoadingId === book.id}
            />
          ))}
        </div>
      )}
    </div>
  );
});
