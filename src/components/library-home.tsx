"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Star } from "lucide-react";
import { CatalogEmpty } from "@/components/library/catalog-empty";
import { CatalogFilters } from "@/components/library/catalog-filters";
import { CatalogGrid } from "@/components/library/catalog-grid";
import { CatalogHeader } from "@/components/library/catalog-header";
import { CatalogSidebar } from "@/components/library/catalog-sidebar";
import { CatalogSkeleton } from "@/components/library/catalog-skeleton";
import { SettingsPanel } from "@/components/library/settings-panel";
import { StatusMessage } from "@/components/ui/status-message";
import { useBlurbModal } from "@/hooks/use-blurb-modal";
import { useLibraryCatalog } from "@/hooks/use-library-catalog";
import { useSettingsModal } from "@/hooks/use-settings-modal";
import type { NavSection } from "@/components/library/types";

function splitBlurbIntoParagraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}

export function LibraryHome() {
  const catalog = useLibraryCatalog();
  const blurb = useBlurbModal();
  const settingsModal = useSettingsModal(catalog.settings, catalog.refreshSettings);
  const settingsRef = useRef<HTMLDivElement>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleNavigate = useCallback(
    (section: NavSection) => {
      setMobileNavOpen(false);
      if (section === "settings") {
        settingsModal.setOpen(true);
        return;
      }
      catalog.setActiveSection(section);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [catalog, settingsModal],
  );

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

  if (catalog.initialLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-paper px-4 text-ink">
        <div className="flex items-center gap-3 rounded-lg border border-rule bg-paper-raised px-5 py-4 text-sm text-ink-soft shadow-paper">
          <span className="inline-block h-2 w-2 animate-pulse-soft rounded-full bg-accent" />
          Opening your library...
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen bg-paper text-ink">
      <CatalogSidebar
        active={catalog.activeSection}
        onNavigate={handleNavigate}
        totalBooks={catalog.totalBooks}
        continueCount={catalog.continueCount}
        libraryDir={catalog.settings?.libraryDir}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <CatalogHeader
          search={catalog.search}
          onSearchChange={catalog.setSearch}
          onScan={catalog.triggerScan}
          scanning={catalog.scanning}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenSettings={() => settingsModal.setOpen(true)}
        />

        <div className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-5 py-8 md:px-8">
          <section aria-labelledby="catalog-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 pb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">
                  {catalog.activeSection === "continue" ? "Continue reading" : "Catalog"}
                </p>
                <h1
                  id="catalog-heading"
                  className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
                >
                  {catalog.activeSection === "continue"
                    ? "Pick up where you left off"
                    : "Your local library"}
                </h1>
                <p className="mt-1 max-w-xl text-sm text-ink-muted">
                  {catalog.activeSection === "continue"
                    ? "Books you've started reading, sorted by most recent activity."
                    : "Browse EPUBs indexed from your library folder. Open one to read, rescan when you add new files."}
                </p>
              </div>
            </div>

            {catalog.scanFeedback.kind !== "idle" ? (
              <StatusMessage
                tone={
                  catalog.scanFeedback.kind === "success"
                    ? "success"
                    : catalog.scanFeedback.kind === "error"
                      ? "danger"
                      : catalog.scanFeedback.kind === "progress"
                        ? "progress"
                        : "info"
                }
                title={catalog.scanFeedback.title}
                onDismiss={() => catalog.setScanFeedback({ kind: "idle" })}
                dismissLabel="Close notification"
              >
                {catalog.scanFeedback.message}
              </StatusMessage>
            ) : null}

            {catalog.catalogError ? (
              <StatusMessage tone="danger" title="Catalog error">
                {catalog.catalogError}
              </StatusMessage>
            ) : null}

            <div className={catalog.scanFeedback.kind !== "idle" ? "pt-3 pb-4" : "pb-4"}>
              <CatalogFilters
                author={catalog.author}
                authors={catalog.authors}
                onAuthorChange={catalog.setAuthor}
                readStatus={catalog.readStatus}
                onReadStatusChange={catalog.setReadStatus}
                sort={catalog.sort}
                onSortChange={catalog.setSort}
                viewMode={catalog.viewMode}
                onViewModeChange={catalog.setViewMode}
                totalCount={catalog.totalBooks}
                visibleCount={catalog.books.length}
              />
            </div>

            {catalog.catalogLoading ? (
              <CatalogSkeleton count={catalog.viewMode === "grid" ? 8 : 4} />
            ) : catalog.books.length === 0 ? (
              <CatalogEmpty
                reason={
                  catalog.activeSection === "continue"
                    ? "no-matches"
                    : catalog.filtersActive
                      ? "no-matches"
                      : "no-books"
                }
                onScan={catalog.triggerScan}
                onOpenSettings={() => settingsModal.setOpen(true)}
                onClearFilters={catalog.filtersActive ? catalog.clearFilters : undefined}
                scanning={catalog.scanning}
              />
            ) : (
              <CatalogGrid
                books={catalog.books}
                view={catalog.viewMode}
                onClearProgress={catalog.clearProgress}
                clearingProgressId={catalog.clearingProgressId}
                onToggleRead={catalog.toggleReadStatus}
                readToggleLoadingId={catalog.togglingReadId}
                onShowInfo={blurb.open}
                infoLoadingId={blurb.loadingBookId}
              />
            )}
          </section>

          <footer className="border-t border-rule pt-6 text-xs text-ink-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>Kirjasto · runs locally</p>
              {catalog.settings?.libraryDir ? (
                <p className="font-mono" title={catalog.settings.libraryDir}>
                  {catalog.settings.libraryDir}
                </p>
              ) : null}
            </div>
          </footer>
        </div>
      </div>

      {mobileNavOpen ? (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          aria-modal="true"
          role="dialog"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            className="absolute inset-0 bg-ink/45"
            aria-label="Close navigation menu"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 h-full w-[280px] max-w-[85vw]">
            <CatalogSidebar
              active={catalog.activeSection}
              onNavigate={handleNavigate}
              totalBooks={catalog.totalBooks}
              continueCount={catalog.continueCount}
              libraryDir={catalog.settings?.libraryDir}
              className="flex h-full bg-paper-raised"
            />
          </div>
        </div>
      ) : null}

      {settingsModal.open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Settings"
          onMouseDown={() => settingsModal.setOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="absolute right-4 top-4 z-10 rounded-md border border-rule-strong bg-paper px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-paper-sunk hover:text-ink"
              onClick={() => settingsModal.setOpen(false)}
            >
              Close
            </button>
            <SettingsPanel
              ref={settingsRef}
              settings={catalog.settings}
              libraryDirInput={settingsModal.libraryDirInput}
              onLibraryDirChange={settingsModal.setLibraryDirInput}
              onValidate={settingsModal.validate}
              onSave={settingsModal.save}
              feedback={settingsModal.feedback}
              validating={settingsModal.validating}
              saving={settingsModal.saving}
            />
          </div>
        </div>
      ) : null}

      {blurb.book ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`About ${blurb.displayTitle}`}
          onMouseDown={blurb.close}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-rule bg-paper-raised shadow-raised"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="absolute right-4 top-4 z-10 rounded-md border border-rule-strong bg-paper px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-paper-sunk hover:text-ink"
              onClick={blurb.close}
            >
              Close
            </button>
            <div className="flex max-h-[78vh] flex-col">
              <div className="border-b border-rule px-6 pb-4 pt-6 pr-24">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">
                  Book details
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold leading-tight text-ink">
                  {blurb.displayTitle}
                </h2>
                <p className="mt-1 text-base text-ink-muted">{blurb.book.author}</p>
              </div>

              <div className="space-y-6 overflow-y-auto px-6 py-5">
                {blurb.loadingBookId === blurb.book.id ? (
                  <div className="rounded-lg border border-rule bg-paper p-4 text-sm text-ink-muted">
                    Fetching blurb and scores...
                  </div>
                ) : blurb.error ? (
                  <StatusMessage tone="danger" title="Could not fetch details">
                    {blurb.error}
                  </StatusMessage>
                ) : (
                  <div className="space-y-8">
                    <div className="rounded-lg border border-rule bg-paper p-4 text-sm text-ink">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                        Ratings
                      </p>
                      {blurb.openLibraryRating !== null ? (
                        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-ink">
                          <Star className="h-4 w-4 text-accent" aria-hidden="true" />
                          <span className="font-semibold">
                            {blurb.openLibraryRating.toFixed(1)}
                            <span className="font-normal text-ink-muted"> / 5</span>
                          </span>
                          <span className="text-ink-muted">
                            ({blurb.openLibraryRatingsCount ?? 0}{" "}
                            {blurb.openLibraryRatingsCount === 1 ? "rating" : "ratings"} on Open
                            Library)
                          </span>
                        </p>
                      ) : blurb.googleRating !== null ? (
                        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-ink">
                          <Star className="h-4 w-4 text-accent" aria-hidden="true" />
                          <span className="font-semibold">
                            {blurb.googleRating.toFixed(1)}
                            <span className="font-normal text-ink-muted"> / 5</span>
                          </span>
                          <span className="text-ink-muted">
                            ({blurb.googleRatingsCount ?? 0}{" "}
                            {blurb.googleRatingsCount === 1 ? "rating" : "ratings"})
                          </span>
                        </p>
                      ) : (
                        <p className="mt-2 text-ink-muted">
                          Rating not available for this edition.
                        </p>
                      )}

                      {blurb.openLibraryWorkKey ? (
                        <a
                          href={`https://openlibrary.org${blurb.openLibraryWorkKey}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 flex w-fit items-center gap-1.5 font-medium text-accent-ink underline underline-offset-2"
                        >
                          Open in Open Library
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                      {blurb.googleInfoLink ? (
                        <a
                          href={blurb.googleInfoLink}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 flex w-fit items-center gap-1.5 font-medium text-accent-ink underline underline-offset-2"
                        >
                          Open in Google Books
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>

                    <div className="pt-8">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                        Blurb
                      </p>
                      {blurb.blurb ? (
                        <div className="space-y-4 text-base leading-8 text-ink">
                          {splitBlurbIntoParagraphs(blurb.blurb).map((paragraph, index) => (
                            <p key={`${blurb.book!.id}-paragraph-${index}`}>{paragraph}</p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-ink-muted">No Open Library blurb found.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
