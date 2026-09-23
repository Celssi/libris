"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/library/modal-dialog";
import { copy, deleteConfirmTitle, selectedCountLabel } from "@/lib/copy";

type CatalogSelectionBarProps = {
  selectedCount: number;
  totalCount: number;
  allSelected: boolean;
  deleting?: boolean;
  onToggleAll: () => void;
  onClear: () => void;
  onDelete: (ids: string[]) => Promise<number>;
  selectedIds: string[];
};

export function CatalogSelectionBar({
  selectedCount,
  totalCount,
  allSelected,
  deleting = false,
  onToggleAll,
  onClear,
  onDelete,
  selectedIds,
}: CatalogSelectionBarProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleConfirm = async () => {
    if (selectedIds.length === 0) return;
    const deleted = await onDelete(selectedIds);
    if (deleted > 0) {
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-9 items-center gap-2 text-sm text-ink-soft">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-rule accent-accent"
            checked={allSelected}
            ref={(node) => {
              if (node) node.indeterminate = selectedCount > 0 && !allSelected;
            }}
            onChange={onToggleAll}
            aria-label={copy.book.selectAll}
          />
          {copy.book.selectAll}
          <span className="text-ink-muted">({totalCount})</span>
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
            <Button type="button" variant="ghost" size="sm" disabled={deleting} onClick={onClear}>
              {copy.book.clearSelection}
            </Button>
          </>
        ) : null}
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
    </>
  );
}
