"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { copy } from "@/lib/copy";

type ModalDialogProps = {
  open: boolean;
  onClose: () => void;
  "aria-label": string;
  className?: string;
  children: ReactNode;
};

export function ModalDialog({
  open,
  onClose,
  "aria-label": ariaLabel,
  className,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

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

  return (
    <dialog
      ref={bindDialog}
      aria-label={ariaLabel}
      className={
        className ??
        "fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-6 backdrop:bg-ink/55 open:flex"
      }
      onClose={onClose}
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-transparent"
        aria-label={copy.dialog.close}
        onClick={onClose}
      />
      <div className="relative z-10">{children}</div>
    </dialog>
  );
}
