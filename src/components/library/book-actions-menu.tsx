"use client";

import { useEffect, useEffectEvent, useRef, type MouseEvent } from "react";
import { CheckCircle2, Circle, Download, Info, MoreHorizontal, RotateCcw } from "lucide-react";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";
import type { CatalogBook } from "./types";

type BookActionsMenuProps = {
  book: CatalogBook;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  align?: "left" | "right";
  onClearProgress?: (bookId: string) => void;
  clearingProgress?: boolean;
  onToggleRead?: (bookId: string, isRead: boolean) => void;
  readToggleLoading?: boolean;
  onShowInfo?: (book: CatalogBook) => void;
  infoLoading?: boolean;
  onDownload: (event: MouseEvent) => void;
  downloading?: boolean;
};

export function BookActionsMenu({
  book,
  open,
  onToggle,
  onClose,
  align = "right",
  onClearProgress,
  clearingProgress,
  onToggleRead,
  readToggleLoading,
  onShowInfo,
  infoLoading,
  onDownload,
  downloading,
}: BookActionsMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const handleOutside = useEffectEvent((target: EventTarget | null) => {
    if (ref.current && target instanceof Node && !ref.current.contains(target)) {
      onClose();
    }
  });

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => handleOutside(event.target);
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-paper-sunk hover:text-ink"
        aria-expanded={open}
        aria-label={copy.book.moreActions}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onToggle();
        }}
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>
      {open ? (
        <div
          className={cn(
            "absolute top-full z-20 mt-1 min-w-48 overflow-hidden rounded-xl border border-rule bg-paper-raised py-1 shadow-float",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {onShowInfo ? (
            <MenuItem
              icon={<Info className="h-4 w-4" />}
              label={infoLoading ? copy.book.loading : copy.book.info}
              disabled={infoLoading}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onShowInfo(book);
                onClose();
              }}
            />
          ) : null}
          {onToggleRead ? (
            <MenuItem
              icon={
                book.isRead ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />
              }
              label={
                readToggleLoading
                  ? copy.book.saving
                  : book.isRead
                    ? copy.book.markUnread
                    : copy.book.markRead
              }
              disabled={readToggleLoading}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onToggleRead(book.id, !book.isRead);
                onClose();
              }}
            />
          ) : null}
          {book.progress && onClearProgress ? (
            <MenuItem
              icon={<RotateCcw className="h-4 w-4" />}
              label={clearingProgress ? copy.book.resetting : copy.book.resetProgress}
              disabled={clearingProgress}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onClearProgress(book.id);
                onClose();
              }}
            />
          ) : null}
          <MenuItem
            icon={<Download className="h-4 w-4" />}
            label={downloading ? copy.book.downloading : copy.book.download}
            disabled={downloading}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onDownload(event);
              onClose();
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-10 w-full items-center gap-2.5 px-3 text-left text-sm text-ink-soft hover:bg-paper-sunk hover:text-ink disabled:opacity-50"
    >
      <span className="text-ink-subtle">{icon}</span>
      {label}
    </button>
  );
}
