"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Circle, Download, Info, MoreHorizontal, RotateCcw } from "lucide-react";
import { copy } from "@/lib/copy";
import { stripReadingOrderPrefix } from "@/lib/title";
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

function runMenuAction(event: MouseEvent<HTMLButtonElement>, action: () => void) {
  event.preventDefault();
  event.stopPropagation();
  action();
}

function readToggleLabel(isRead: boolean, loading: boolean) {
  if (loading) return copy.book.saving;
  if (isRead) return copy.book.markUnread;
  return copy.book.markRead;
}

function InfoAction({
  book,
  onShowInfo,
  infoLoading,
  onClose,
}: {
  book: CatalogBook;
  onShowInfo?: (book: CatalogBook) => void;
  infoLoading?: boolean;
  onClose: () => void;
}) {
  if (!onShowInfo) return null;
  return (
    <MenuItem
      icon={<Info className="h-4 w-4" />}
      label={infoLoading ? copy.book.loading : copy.book.info}
      disabled={infoLoading}
      onClick={(event) => {
        runMenuAction(event, () => {
          onShowInfo(book);
          onClose();
        });
      }}
    />
  );
}

function ReadAction({
  book,
  onToggleRead,
  readToggleLoading,
  onClose,
}: {
  book: CatalogBook;
  onToggleRead?: (bookId: string, isRead: boolean) => void;
  readToggleLoading?: boolean;
  onClose: () => void;
}) {
  if (!onToggleRead) return null;
  return (
    <MenuItem
      icon={book.isRead ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
      label={readToggleLabel(book.isRead, Boolean(readToggleLoading))}
      disabled={readToggleLoading}
      onClick={(event) => {
        runMenuAction(event, () => {
          onToggleRead(book.id, !book.isRead);
          onClose();
        });
      }}
    />
  );
}

function ResetAction({
  book,
  onClearProgress,
  clearingProgress,
  onClose,
}: {
  book: CatalogBook;
  onClearProgress?: (bookId: string) => void;
  clearingProgress?: boolean;
  onClose: () => void;
}) {
  if (!book.progress || !onClearProgress) return null;
  return (
    <MenuItem
      icon={<RotateCcw className="h-4 w-4" />}
      label={clearingProgress ? copy.book.resetting : copy.book.resetProgress}
      disabled={clearingProgress}
      onClick={(event) => {
        runMenuAction(event, () => {
          onClearProgress(book.id);
          onClose();
        });
      }}
    />
  );
}

function DownloadAction({
  downloading,
  onDownload,
  onClose,
}: {
  downloading?: boolean;
  onDownload: (event: MouseEvent) => void;
  onClose: () => void;
}) {
  return (
    <MenuItem
      icon={<Download className="h-4 w-4" />}
      label={downloading ? copy.book.downloading : copy.book.download}
      disabled={downloading}
      onClick={(event) => {
        runMenuAction(event, () => {
          onDownload(event);
          onClose();
        });
      }}
    />
  );
}

const MENU_WIDTH = 208;
const MENU_GAP = 4;
const VIEWPORT_MARGIN = 8;

type MenuPosition = { top: number; left: number; placement: "below" | "above" };

/**
 * Fixed-position coordinates for the menu next to its trigger. The menu is
 * portalled to <body>, so card overflow / content-visibility containment can
 * no longer clip it; it flips above the trigger near the bottom edge and is
 * clamped inside the viewport horizontally.
 */
function menuPosition(trigger: DOMRect, menuHeight: number, align: "left" | "right"): MenuPosition {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rawLeft = align === "right" ? trigger.right - MENU_WIDTH : trigger.left;
  const left = Math.min(
    Math.max(VIEWPORT_MARGIN, rawLeft),
    Math.max(VIEWPORT_MARGIN, vw - MENU_WIDTH - VIEWPORT_MARGIN),
  );
  const below = trigger.bottom + MENU_GAP;
  const fitsBelow = below + menuHeight <= vh - VIEWPORT_MARGIN;
  const above = trigger.top - MENU_GAP - menuHeight;
  if (fitsBelow || above < VIEWPORT_MARGIN) {
    return { top: below, left, placement: "below" };
  }
  return { top: above, left, placement: "above" };
}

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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const menuId = useId();
  const title = stripReadingOrderPrefix(book.title);

  const close = useEffectEvent((restoreFocus: boolean) => {
    onClose();
    if (restoreFocus) triggerRef.current?.focus();
  });

  const reposition = useEffectEvent(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const height = menuRef.current?.offsetHeight ?? 0;
    setPosition(menuPosition(trigger.getBoundingClientRect(), height, align));
  });

  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    // Position after paint so the menu height is known, and so this layout
    // effect does not call setState synchronously.
    const frame = requestAnimationFrame(() => {
      reposition();
      requestAnimationFrame(() => {
        reposition();
        menuRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      close(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(true);
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const items = [
        ...(menuRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []),
      ];
      if (items.length === 0) return;
      event.preventDefault();
      const index = items.indexOf(document.activeElement as HTMLButtonElement);
      const step = event.key === "ArrowDown" ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    };
    // Close rather than chase the trigger while the page scrolls.
    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      close(false);
    };
    const onResize = () => reposition();
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-paper-sunk hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-label={`${copy.book.moreActions}: ${title}`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onToggle();
        }}
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              id={menuId}
              role="menu"
              aria-label={`${copy.book.moreActions}: ${title}`}
              style={{
                position: "fixed",
                top: position?.top ?? -9999,
                left: position?.left ?? -9999,
                width: MENU_WIDTH,
                visibility: position ? "visible" : "hidden",
              }}
              className="z-50 overflow-hidden rounded-xl border border-rule bg-paper-raised py-1 shadow-float"
            >
              <InfoAction
                book={book}
                onShowInfo={onShowInfo}
                infoLoading={infoLoading}
                onClose={onClose}
              />
              <ReadAction
                book={book}
                onToggleRead={onToggleRead}
                readToggleLoading={readToggleLoading}
                onClose={onClose}
              />
              <ResetAction
                book={book}
                onClearProgress={onClearProgress}
                clearingProgress={clearingProgress}
                onClose={onClose}
              />
              <DownloadAction downloading={downloading} onDownload={onDownload} onClose={onClose} />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  disabled?: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-11 w-full items-center gap-2.5 px-3 text-left text-sm text-ink-soft hover:bg-paper-sunk hover:text-ink disabled:opacity-50"
    >
      <span className="text-ink-subtle" aria-hidden="true">
        {icon}
      </span>
      {label}
    </button>
  );
}
