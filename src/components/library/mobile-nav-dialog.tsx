"use client";

import { useCallback, useEffect, useEffectEvent, useRef } from "react";
import { CatalogSidebar } from "@/components/library/catalog-sidebar";
import type { NavSection } from "@/components/library/types";

type MobileNavDialogProps = {
  open: boolean;
  onClose: () => void;
  active: NavSection;
  onNavigate: (section: NavSection) => void;
  totalBooks: number;
  continueCount: number;
  libraryDir?: string | null;
};

export function MobileNavDialog({
  open,
  onClose,
  active,
  onNavigate,
  totalBooks,
  continueCount,
  libraryDir,
}: MobileNavDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const handleClose = useEffectEvent(onClose);

  const bindDialog = useCallback(
    (node: HTMLDialogElement | null) => {
      dialogRef.current = node;
      if (!node) return;
      if (open && !node.open) {
        node.showModal();
      } else if (!open && node.open) {
        node.close();
      }
    },
    [open],
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={bindDialog}
      aria-label="Navigation menu"
      className="fixed inset-0 z-40 m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-0 backdrop:bg-ink/45 open:block lg:hidden"
      onClose={onClose}
    >
      <button
        type="button"
        className="absolute inset-0 bg-ink/45"
        aria-label="Close navigation menu"
        onClick={onClose}
      />
      <div className="relative z-10 h-full w-[280px] max-w-[85vw]">
        <CatalogSidebar
          active={active}
          onNavigate={onNavigate}
          totalBooks={totalBooks}
          continueCount={continueCount}
          libraryDir={libraryDir ?? undefined}
          className="flex h-full bg-paper-raised"
        />
      </div>
    </dialog>
  );
}
