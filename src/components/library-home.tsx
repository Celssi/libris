"use client";

import { useCallback, useRef, useState } from "react";
import { BlurbDialog } from "@/components/library/blurb-dialog";
import { CatalogEmpty } from "@/components/library/catalog-empty";
import { CatalogFilters } from "@/components/library/catalog-filters";
import { CatalogGrid } from "@/components/library/catalog-grid";
import { CatalogHeader } from "@/components/library/catalog-header";
import { CatalogSidebar } from "@/components/library/catalog-sidebar";
import { CatalogSkeleton } from "@/components/library/catalog-skeleton";
import { MobileNavDialog } from "@/components/library/mobile-nav-dialog";
import { SettingsDialog } from "@/components/library/settings-dialog";
import { StatusMessage } from "@/components/ui/status-message";
import { useBlurbModal } from "@/hooks/use-blurb-modal";
import { useLibraryCatalog } from "@/hooks/use-library-catalog";
import { useSettingsModal } from "@/hooks/use-settings-modal";
import type { NavSection } from "@/components/library/types";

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

      <MobileNavDialog
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        active={catalog.activeSection}
        onNavigate={handleNavigate}
        totalBooks={catalog.totalBooks}
        continueCount={catalog.continueCount}
        libraryDir={catalog.settings?.libraryDir}
      />

      <SettingsDialog
        open={settingsModal.open}
        onClose={() => settingsModal.setOpen(false)}
        settingsRef={settingsRef}
        settings={catalog.settings}
        libraryDirInput={settingsModal.libraryDirInput}
        onLibraryDirChange={settingsModal.setLibraryDirInput}
        onValidate={settingsModal.validate}
        onSave={settingsModal.save}
        feedback={settingsModal.feedback}
        validating={settingsModal.validating}
        saving={settingsModal.saving}
      />

      {blurb.book ? (
        <BlurbDialog
          book={blurb.book}
          displayTitle={blurb.displayTitle}
          blurb={blurb.blurb}
          error={blurb.error}
          loadingBookId={blurb.loadingBookId}
          openLibraryRating={blurb.openLibraryRating}
          openLibraryRatingsCount={blurb.openLibraryRatingsCount}
          openLibraryWorkKey={blurb.openLibraryWorkKey}
          googleRating={blurb.googleRating}
          googleRatingsCount={blurb.googleRatingsCount}
          googleInfoLink={blurb.googleInfoLink}
          onClose={blurb.close}
        />
      ) : null}
    </main>
  );
}
