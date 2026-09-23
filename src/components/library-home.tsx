"use client";

import { useCallback, useRef } from "react";
import { BlurbDialog } from "@/components/library/blurb-dialog";
import { CatalogEmpty } from "@/components/library/catalog-empty";
import { CatalogFilters } from "@/components/library/catalog-filters";
import { CatalogGrid } from "@/components/library/catalog-grid";
import { CatalogHeader } from "@/components/library/catalog-header";
import { CatalogSidebar } from "@/components/library/catalog-sidebar";
import { CatalogSkeleton } from "@/components/library/catalog-skeleton";
import { ContinueHero } from "@/components/library/continue-hero";
import { MobileTabBar } from "@/components/library/mobile-tab-bar";
import { SettingsDialog } from "@/components/library/settings-dialog";
import { StatusMessage } from "@/components/ui/status-message";
import { useAuth } from "@/context/AuthContext";
import { useBlurbModal } from "@/hooks/use-blurb-modal";
import { useLibraryCatalog } from "@/hooks/use-library-catalog";
import { useSettingsModal } from "@/hooks/use-settings-modal";
import { copy } from "@/lib/copy";
import type { NavSection } from "@/components/library/types";

export function LibraryHome() {
  const catalog = useLibraryCatalog();
  const blurb = useBlurbModal();
  const settingsModal = useSettingsModal();
  const settingsRef = useRef<HTMLDivElement>(null);
  const { signOut } = useAuth();

  const handleNavigate = useCallback(
    (section: NavSection) => {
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
      <main className="grid min-h-dvh place-items-center bg-paper px-4 text-ink">
        <div className="flex items-center gap-3 rounded-2xl border border-rule bg-paper-raised px-5 py-4 text-sm text-ink-soft shadow-paper">
          <span className="inline-block h-2 w-2 animate-pulse-soft rounded-full bg-accent" />
          {copy.auth.opening}
        </div>
      </main>
    );
  }

  const isContinue = catalog.activeSection === "continue";
  const emptyReason = catalog.filtersActive
    ? "no-matches"
    : isContinue
      ? "no-progress"
      : "no-books";

  return (
    <main className="flex min-h-dvh bg-paper text-ink">
      <CatalogSidebar
        active={catalog.activeSection}
        onNavigate={handleNavigate}
        totalBooks={catalog.totalBooks}
        continueCount={catalog.continueCount}
        onSignOut={signOut}
      />

      <div className="flex min-w-0 flex-1 flex-col pb-mobile-nav">
        <CatalogHeader
          search={catalog.search}
          onSearchChange={catalog.setSearch}
          onScan={catalog.triggerScan}
          scanning={catalog.scanning}
        />

        <div className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-4 py-6 md:px-8 md:py-8">
          {catalog.lastReadBook && catalog.activeSection === "catalog" && !catalog.filtersActive ? (
            <ContinueHero book={catalog.lastReadBook} />
          ) : null}

          <section aria-labelledby="catalog-heading" className="space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
                {isContinue ? copy.library.continueKicker : copy.library.catalogKicker}
              </p>
              <h1
                id="catalog-heading"
                className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
              >
                {isContinue ? copy.library.continueTitle : copy.library.catalogTitle}
              </h1>
              <p className="max-w-xl text-sm text-ink-muted">
                {isContinue ? copy.library.continueLead : copy.library.catalogLead}
              </p>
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
                dismissLabel={copy.library.closeNotice}
              >
                {catalog.scanFeedback.message}
              </StatusMessage>
            ) : null}

            {catalog.catalogError ? (
              <StatusMessage tone="danger" title={copy.library.catalogError}>
                {catalog.catalogError}
              </StatusMessage>
            ) : null}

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

            {catalog.catalogLoading ? (
              <CatalogSkeleton count={catalog.viewMode === "grid" ? 8 : 4} />
            ) : catalog.books.length === 0 ? (
              <CatalogEmpty
                reason={emptyReason}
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
        </div>
      </div>

      <MobileTabBar
        active={settingsModal.open ? "settings" : catalog.activeSection}
        onNavigate={handleNavigate}
        continueCount={catalog.continueCount}
      />

      <SettingsDialog
        open={settingsModal.open}
        onClose={() => settingsModal.setOpen(false)}
        settingsRef={settingsRef}
        settings={catalog.settings}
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
