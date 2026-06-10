"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Bookmark, Check, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Bookmark as BookmarkType } from "@/lib/types";

type ReaderBookmarksProps = {
  bookmarks: BookmarkType[];
  open: boolean;
  onToggle: () => void;
  onAdd: (label: string) => void;
  onRemove: (id: number) => void;
  onNavigate: (cfi: string) => void;
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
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
          className="h-8 gap-1 px-2 sm:px-2.5 text-[11px]"
          aria-label="Add bookmark"
          onClick={startAdding}
        >
          <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          size="sm"
          variant={open ? "secondary" : "outline"}
          className="h-8 gap-1 px-2 sm:px-2.5 text-[11px]"
          aria-label="Toggle bookmarks panel"
          onClick={onToggle}
        >
          <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {bookmarks.length > 0 ? <span className="tabular-nums">{bookmarks.length}</span> : null}
        </Button>
      </div>

      {open ? (
        <div className="absolute right-0 top-full z-30 mt-1 w-72 max-h-80 overflow-y-auto rounded-lg border border-rule bg-paper-raised shadow-raised">
          <div className="border-b border-rule px-3 py-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Bookmarks
            </p>
          </div>

          {adding ? (
            <div className="flex items-center gap-1.5 border-b border-rule px-3 py-2">
              <input
                ref={inputRef}
                id="bookmark-name-input"
                type="text"
                className="min-w-0 flex-1 rounded border border-rule bg-paper px-2 py-1 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                placeholder="Bookmark name"
                aria-label="Bookmark name"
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
                aria-label="Save bookmark"
                onClick={submitBookmark}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {bookmarks.length === 0 && !adding ? (
            <div className="px-3 py-4 text-center text-xs text-ink-muted">
              No bookmarks yet. Click + to bookmark the current page.
            </div>
          ) : (
            <ul className="divide-y divide-rule">
              {bookmarks.map((bm) => (
                <li key={bm.id} className="group flex items-center gap-2 px-3 py-2">
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => onNavigate(bm.cfi)}
                  >
                    <p className="truncate text-sm font-medium text-ink">
                      {bm.label || "Bookmark"}
                    </p>
                    <p className="text-[10px] text-ink-muted">{formatDate(bm.createdAt)}</p>
                  </button>
                  <button
                    type="button"
                    className="shrink-0 rounded p-1 text-ink-muted opacity-0 hover:bg-paper-sunk hover:text-danger-ink group-hover:opacity-100"
                    aria-label="Remove bookmark"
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
