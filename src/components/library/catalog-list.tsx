"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/library/modal-dialog";
import { copy, deleteConfirmTitle, selectedCountLabel } from "@/lib/copy";
import { formatPercent } from "@/lib/format";
import { stripReadingOrderPrefix } from "@/lib/title";
import { cn } from "@/lib/utils";
import type { CatalogBook } from "./types";

type CatalogListProps = {
  books: CatalogBook[];
  deleting?: boolean;
  onDelete: (ids: string[]) => Promise<number>;
};

export function CatalogList({ books, deleting = false, onDelete }: CatalogListProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const visibleIds = useMemo(() => books.map((book) => book.id), [books]);

  useEffect(() => {
    setSelected((previous) => {
      const next = new Set<string>();
      for (const id of previous) {
        if (visibleIds.includes(id)) next.add(id);
      }
      return next.size === previous.size ? previous : next;
    });
  }, [visibleIds]);

  const selectedCount = selected.size;
  const allSelected = books.length > 0 && selectedCount === books.length;

  const toggle = (id: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(visibleIds));
  };

  const handleConfirm = async () => {
    const ids = [...selected];
    if (ids.length === 0) return;
    const deleted = await onDelete(ids);
    if (deleted > 0) {
      setSelected(new Set());
      setConfirmOpen(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-9 items-center gap-2 text-sm text-ink-soft">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-rule accent-accent"
            checked={allSelected}
            ref={(node) => {
              if (node) node.indeterminate = selectedCount > 0 && !allSelected;
            }}
            onChange={toggleAll}
            aria-label={copy.book.selectAll}
          />
          {copy.book.selectAll}
        </label>
        {selectedCount > 0 ? (
          <>
            <span className="text-sm tabular-nums text-ink-muted">
              {selectedCountLabel(selectedCount)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-danger-ink/25 text-danger-ink hover:border-danger-ink/50 hover:bg-danger-soft hover:text-danger-ink"
              disabled={deleting}
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {deleting ? copy.book.deleting : copy.book.deleteSelected}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={deleting}
              onClick={() => setSelected(new Set())}
            >
              {copy.book.clearSelection}
            </Button>
          </>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-rule bg-paper-raised">
        <ul>
          {books.map((book) => {
            const title = stripReadingOrderPrefix(book.title);
            const checked = selected.has(book.id);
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
                  onChange={() => toggle(book.id)}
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

      {confirmOpen ? (
        <ModalDialog
          open
          aria-label={deleteConfirmTitle(selectedCount)}
          onClose={() => {
            if (!deleting) setConfirmOpen(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-rule bg-paper-raised p-6 shadow-raised"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 className="font-display text-xl font-semibold text-ink">
              {deleteConfirmTitle(selectedCount)}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {copy.book.deleteConfirmLead}
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={() => setConfirmOpen(false)}
              >
                {copy.book.deleteCancel}
              </Button>
              <Button
                type="button"
                disabled={deleting}
                className="bg-danger-ink text-white hover:bg-danger-ink/90"
                onClick={() => void handleConfirm()}
              >
                {deleting ? copy.book.deleting : copy.book.deleteConfirm}
              </Button>
            </div>
          </div>
        </ModalDialog>
      ) : null}
    </div>
  );
}
