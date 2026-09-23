"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Bookmark, Check, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";
import { formatDateTime } from "@/lib/format";
import type { Bookmark as BookmarkType } from "@/lib/types";

type ReaderBookmarksProps = {
  bookmarks: BookmarkType[];
  open: boolean;
  onToggle: () => void;
  onAdd: (label: string) => void;
  onRemove: (id: string) => void;
  onNavigate: (cfi: string) => void;
};

function formatDate(iso: string): string {
  return formatDateTime(iso) ?? iso;
}

export function ReaderBookmarks({
  bookmarks,
  open,
  onToggle,
  onAdd,
  onRemove,
  onNavigate,
}: ReaderBookmarksProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState("");

  const handleOutsideClick = useEffectEvent(() => {
    onToggle();
    setAdding(false);
    setNewLabel("");
  });

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleOutsideClick();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const submitBookmark = () => {
    onAdd(newLabel.trim());
    setNewLabel("");
    setAdding(false);
  };

  const startAdding = () => {
    setAdding(true);
    setNewLabel("");
    if (!open) onToggle();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div ref={containerRef}>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="hidden h-8 gap-1 rounded-full px-2 text-[11px] sm:px-2.5 md:inline-flex"
          aria-label={copy.bookmarks.add}
          onClick={startAdding}
        >
          <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          size="sm"
          variant={open ? "secondary" : "outline"}
          className={`h-8 gap-1 rounded-full p-0 text-[11px] ${bookmarks.length > 0 ? "w-auto px-2.5" : "w-8"}`}
          aria-label={copy.bookmarks.toggle}
          onClick={onToggle}
        >
          <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {bookmarks.length > 0 ? <span className="tabular-nums">{bookmarks.length}</span> : null}
        </Button>
      </div>

      {open ? (
        <div className="absolute -right-10 top-full z-30 mt-2 max-h-80 w-[min(18rem,calc(100vw-2.5rem))] overflow-y-auto rounded-xl border border-rule bg-paper-raised shadow-raised md:right-0">
          <div className="flex items-center justify-between gap-3 border-b border-rule px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              {copy.bookmarks.title}
            </p>
            {!adding ? (
              <button
                type="button"
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover md:hidden"
                onClick={startAdding}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.bookmarks.addShort}
              </button>
            ) : null}
          </div>

          {adding ? (
            <div className="flex items-center gap-2 border-b border-rule px-4 py-3">
              <input
                ref={inputRef}
                id="bookmark-name-input"
                type="text"
                className="min-w-0 flex-1 rounded border border-rule bg-paper px-2 py-1 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                placeholder={copy.bookmarks.name}
                aria-label={copy.bookmarks.name}
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitBookmark();
                  if (e.key === "Escape") {
                    setAdding(false);
                    setNewLabel("");
                  }
                }}
              />
              <button
                type="button"
                className="shrink-0 rounded p-1 text-accent hover:bg-paper-sunk"
                aria-label={copy.bookmarks.save}
                onClick={submitBookmark}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {bookmarks.length === 0 && !adding ? (
            <div className="px-4 py-5 text-center text-xs text-ink-muted">
              {copy.bookmarks.empty}
            </div>
          ) : (
            <ul className="divide-y divide-rule">
              {bookmarks.map((bm) => (
                <li key={bm.id} className="group flex items-center gap-2 px-4 py-3">
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => onNavigate(bm.cfi)}
                  >
                    <p className="truncate text-sm font-medium text-ink">
                      {bm.label || copy.bookmarks.defaultLabel}
                    </p>
                    <p className="text-[10px] text-ink-muted">{formatDate(bm.createdAt)}</p>
                  </button>
                  <button
                    type="button"
                    className="shrink-0 rounded p-1 text-ink-muted opacity-0 hover:bg-paper-sunk hover:text-danger-ink group-hover:opacity-100"
                    aria-label={copy.bookmarks.remove}
                    onClick={() => onRemove(bm.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
