"use client";

import { RefreshCw, Upload } from "lucide-react";
import { ShellThemeToggle } from "@/components/shell-theme-toggle";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/copy";
import { MAX_EPUB_MB } from "@/lib/upload";
import { cn } from "@/lib/utils";

type CatalogSettingsProps = {
  onScan: () => void;
  onUpload: (file: File) => void;
  scanning: boolean;
  uploading: boolean;
};

export function CatalogSettings({ onScan, onUpload, scanning, uploading }: CatalogSettingsProps) {
  const busy = scanning || uploading;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-rule bg-paper-raised p-6 shadow-paper md:p-8">
        <h2 className="font-display text-xl font-semibold text-ink">{copy.settings.themeTitle}</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
          {copy.settings.themeLead}
        </p>
        <div className="mt-5">
          <ShellThemeToggle labeled />
        </div>
      </section>

      <section className="rounded-2xl border border-rule bg-paper-raised p-6 shadow-paper md:p-8">
        <h2 className="font-display text-xl font-semibold text-ink">
          {copy.settings.libraryTitle}
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
          {copy.settings.libraryLead}
        </p>
        <dl className="mt-5 rounded-xl bg-paper-sunk px-4 py-3 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <dt className="text-ink-muted">{copy.settings.sourceLabel}</dt>
            <dd className="font-medium text-ink">{copy.settings.sourceValue}</dd>
          </div>
        </dl>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
          {copy.settings.libraryHint}
        </p>
      </section>

      <section className="rounded-2xl border border-rule bg-paper-raised p-6 shadow-paper md:p-8">
        <h2 className="font-display text-xl font-semibold text-ink">{copy.settings.booksTitle}</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
          {copy.settings.booksLead} Enimmäiskoko {MAX_EPUB_MB} Mt.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <label
            className={cn(
              "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white shadow-paper hover:bg-accent-hover",
              busy && "pointer-events-none opacity-50",
            )}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            {uploading ? copy.library.uploading : copy.library.upload}
            <input
              type="file"
              accept=".epub,application/epub+zip"
              className="sr-only"
              disabled={busy}
              aria-label={copy.library.uploadAria}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) onUpload(file);
              }}
            />
          </label>
          <Button type="button" variant="outline" onClick={onScan} disabled={busy}>
            <RefreshCw className={cn("h-4 w-4", scanning && "animate-spin")} aria-hidden="true" />
            {scanning ? copy.library.scanning : copy.library.scan}
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border border-rule bg-paper-raised p-6 shadow-paper md:p-8">
        <h2 className="font-display text-xl font-semibold text-ink">
          {copy.settings.offlineTitle}
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
          {copy.settings.offlineLead}
        </p>
      </section>
    </div>
  );
}
