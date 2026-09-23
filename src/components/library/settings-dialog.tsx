"use client";

import { type RefObject } from "react";
import { ModalDialog } from "@/components/library/modal-dialog";
import { SettingsPanel } from "@/components/library/settings-panel";
import { copy } from "@/lib/copy";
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
    <ModalDialog open={open} onClose={onClose} aria-label={copy.settings.title}>
      <div
        className="relative z-10 w-full max-w-lg px-1"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="absolute right-4 top-4 z-10 rounded-full border border-rule-strong bg-paper px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-paper-sunk hover:text-ink"
          onClick={onClose}
        >
          {copy.settings.close}
        </button>
        <SettingsPanel ref={settingsRef} settings={settings} />
      </div>
    </ModalDialog>
  );
}
