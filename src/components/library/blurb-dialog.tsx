"use client";

import { ExternalLink, Star } from "lucide-react";
import { ModalDialog } from "@/components/library/modal-dialog";
import { StatusMessage } from "@/components/ui/status-message";
import type { CatalogBook } from "@/components/library/types";
import { aboutBookAria, copy, ratingCountLabel } from "@/lib/copy";

type BlurbDialogProps = {
  book: CatalogBook;
  displayTitle: string;
  blurb: string | null;
  error: string | null;
  loadingBookId: string | null;
  openLibraryRating: number | null;
  openLibraryRatingsCount: number | null;
  openLibraryWorkKey: string | null;
  googleRating: number | null;
  googleRatingsCount: number | null;
  googleInfoLink: string | null;
  onClose: () => void;
};

function splitBlurbIntoParagraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}

export function BlurbDialog({
  book,
  displayTitle,
  blurb,
  error,
  loadingBookId,
  openLibraryRating,
  openLibraryRatingsCount,
  openLibraryWorkKey,
  googleRating,
  googleRatingsCount,
  googleInfoLink,
  onClose,
}: BlurbDialogProps) {
  return (
    <ModalDialog open aria-label={aboutBookAria(displayTitle)} onClose={onClose}>
      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-rule bg-paper-raised shadow-raised"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="absolute right-4 top-4 z-10 rounded-full border border-rule-strong bg-paper px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-paper-sunk hover:text-ink"
          onClick={onClose}
        >
          {copy.dialog.close}
        </button>
        <div className="flex max-h-[78vh] flex-col">
          <div className="border-b border-rule px-6 pb-4 pt-6 pr-24">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">
              {copy.details.title}
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold leading-tight text-ink">
              {displayTitle}
            </h2>
            <p className="mt-1 text-base text-ink-muted">{book.author}</p>
          </div>

          <div className="space-y-6 overflow-y-auto px-6 py-5">
            {loadingBookId === book.id ? (
              <div className="rounded-lg border border-rule bg-paper p-4 text-sm text-ink-muted">
                {copy.details.fetching}
              </div>
            ) : error ? (
              <StatusMessage tone="danger" title={copy.details.fetchFailed}>
                {error}
              </StatusMessage>
            ) : (
              <div className="space-y-8">
                <div className="rounded-lg border border-rule bg-paper p-4 text-sm text-ink">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    {copy.details.ratings}
                  </p>
                  {openLibraryRating !== null ? (
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-ink">
                      <Star className="h-4 w-4 text-accent" aria-hidden="true" />
                      <span className="font-semibold">
                        {openLibraryRating.toFixed(1)}
                        <span className="font-normal text-ink-muted"> / 5</span>
                      </span>
                      <span className="text-ink-muted">
                        ({openLibraryRatingsCount ?? 0}{" "}
                        {ratingCountLabel(openLibraryRatingsCount ?? 0)} Open Libraryssa)
                      </span>
                    </p>
                  ) : googleRating !== null ? (
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-ink">
                      <Star className="h-4 w-4 text-accent" aria-hidden="true" />
                      <span className="font-semibold">
                        {googleRating.toFixed(1)}
                        <span className="font-normal text-ink-muted"> / 5</span>
                      </span>
                      <span className="text-ink-muted">
                        ({googleRatingsCount ?? 0} {ratingCountLabel(googleRatingsCount ?? 0)})
                      </span>
                    </p>
                  ) : (
                    <p className="mt-2 text-ink-muted">{copy.details.ratingUnavailable}</p>
                  )}

                  {openLibraryWorkKey ? (
                    <a
                      href={`https://openlibrary.org${openLibraryWorkKey}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 flex w-fit items-center gap-1.5 font-medium text-accent-ink underline underline-offset-2"
                    >
                      {copy.details.openLibrary}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                  {googleInfoLink ? (
                    <a
                      href={googleInfoLink}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 flex w-fit items-center gap-1.5 font-medium text-accent-ink underline underline-offset-2"
                    >
                      {copy.details.googleBooks}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>

                <div className="pt-8">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    {copy.details.blurb}
                  </p>
                  {blurb ? (
                    <div className="space-y-4 text-base leading-8 text-ink">
                      {splitBlurbIntoParagraphs(blurb).map((paragraph) => (
                        <p key={`${book.id}-${paragraph.slice(0, 80)}`}>{paragraph}</p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-ink-muted">{copy.details.noBlurb}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
