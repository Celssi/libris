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

function RatingScore({ rating, countLabel }: { rating: number; countLabel: string }) {
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-ink">
      <Star className="h-4 w-4 text-accent" aria-hidden="true" />
      <span className="font-semibold">
        {rating.toFixed(1)}
        <span className="font-normal text-ink-muted"> / 5</span>
      </span>
      <span className="text-ink-muted">({countLabel})</span>
    </p>
  );
}

function SourceLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="mt-3 flex w-fit items-center gap-1.5 font-medium text-accent-ink underline underline-offset-2"
    >
      {label}
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}

function BlurbRating({
  openLibraryRating,
  openLibraryRatingsCount,
  openLibraryWorkKey,
  googleRating,
  googleRatingsCount,
  googleInfoLink,
}: Pick<
  BlurbDialogProps,
  | "openLibraryRating"
  | "openLibraryRatingsCount"
  | "openLibraryWorkKey"
  | "googleRating"
  | "googleRatingsCount"
  | "googleInfoLink"
>) {
  const openLibraryCount = openLibraryRatingsCount ?? 0;
  const googleCount = googleRatingsCount ?? 0;

  return (
    <div className="rounded-lg border border-rule bg-paper p-4 text-sm text-ink">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
        {copy.details.ratings}
      </p>
      {openLibraryRating !== null ? (
        <RatingScore
          rating={openLibraryRating}
          countLabel={`${openLibraryCount} ${ratingCountLabel(openLibraryCount)} Open Libraryssa`}
        />
      ) : googleRating !== null ? (
        <RatingScore
          rating={googleRating}
          countLabel={`${googleCount} ${ratingCountLabel(googleCount)}`}
        />
      ) : (
        <p className="mt-2 text-ink-muted">{copy.details.ratingUnavailable}</p>
      )}

      {openLibraryWorkKey ? (
        <SourceLink
          href={`https://openlibrary.org${openLibraryWorkKey}`}
          label={copy.details.openLibrary}
        />
      ) : null}
      {googleInfoLink ? (
        <SourceLink href={googleInfoLink} label={copy.details.googleBooks} />
      ) : null}
    </div>
  );
}

function BlurbText({ bookId, blurb }: { bookId: string; blurb: string | null }) {
  if (!blurb) {
    return <p className="text-sm text-ink-muted">{copy.details.noBlurb}</p>;
  }

  return (
    <div className="space-y-4 text-base leading-8 text-ink">
      {splitBlurbIntoParagraphs(blurb).map((paragraph) => (
        <p key={`${bookId}-${paragraph.slice(0, 80)}`}>{paragraph}</p>
      ))}
    </div>
  );
}

function BlurbLoaded(props: BlurbDialogProps) {
  return (
    <div className="space-y-8">
      <BlurbRating
        openLibraryRating={props.openLibraryRating}
        openLibraryRatingsCount={props.openLibraryRatingsCount}
        openLibraryWorkKey={props.openLibraryWorkKey}
        googleRating={props.googleRating}
        googleRatingsCount={props.googleRatingsCount}
        googleInfoLink={props.googleInfoLink}
      />

      <div className="pt-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
          {copy.details.blurb}
        </p>
        <BlurbText bookId={props.book.id} blurb={props.blurb} />
      </div>
    </div>
  );
}

export function BlurbDialog(props: BlurbDialogProps) {
  const { book, displayTitle, error, loadingBookId, onClose } = props;
  const loading = loadingBookId === book.id;

  return (
    <ModalDialog open aria-label={aboutBookAria(displayTitle)} onClose={onClose}>
      <div
        role="presentation"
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
          <div className="border-b border-rule px-8 pb-6 pt-8 pr-24">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">
              {copy.details.title}
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink">
              {displayTitle}
            </h2>
            <p className="mt-2 text-base text-ink-muted">{book.author}</p>
          </div>

          <div className="space-y-8 overflow-y-auto px-8 py-7">
            {loading ? (
              <div className="rounded-lg border border-rule bg-paper p-4 text-sm text-ink-muted">
                {copy.details.fetching}
              </div>
            ) : error ? (
              <StatusMessage tone="danger" title={copy.details.fetchFailed}>
                {error}
              </StatusMessage>
            ) : (
              <BlurbLoaded {...props} />
            )}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
