"use client";

import { type RefObject } from "react";
import { ModalDialog } from "@/components/library/modal-dialog";
import { SettingsPanel } from "@/components/library/settings-panel";
import type { CatalogSettings } from "./types";

type SettingsDialogProps = {
  open: boolean;
  onClose: () => void;
  settingsRef: RefObject<HTMLDivElement | null>;
  settings: CatalogSettings | null;
};

export function SettingsDialog({ open, onClose, settingsRef, settings }: SettingsDialogProps) {
  if (!open) return null;

  return (
    <ModalDialog open={open} onClose={onClose} aria-label="Settings">
      <div
        className="relative z-10 w-full max-w-3xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="absolute right-4 top-4 z-10 rounded-md border border-rule-strong bg-paper px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-paper-sunk hover:text-ink"
          onClick={onClose}
        >
          Close
        </button>
        <SettingsPanel ref={settingsRef} settings={settings} />
      </div>
    </ModalDialog>
  );
}
