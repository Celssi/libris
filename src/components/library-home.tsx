"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BlurbDialog } from "@/components/library/blurb-dialog";
import { CatalogEmpty } from "@/components/library/catalog-empty";
import { CatalogFilters } from "@/components/library/catalog-filters";
import { CatalogGrid } from "@/components/library/catalog-grid";
import { CatalogHeader } from "@/components/library/catalog-header";
import { CatalogSidebar } from "@/components/library/catalog-sidebar";
import { CatalogSkeleton } from "@/components/library/catalog-skeleton";
import { ContinueHero } from "@/components/library/continue-hero";
import { MobileTabBar } from "@/components/library/mobile-tab-bar";
import { StatusMessage } from "@/components/ui/status-message";
import { useAuth } from "@/context/AuthContext";
import { useBlurbModal } from "@/hooks/use-blurb-modal";
import { useLibraryCatalog } from "@/hooks/use-library-catalog";
import { copy } from "@/lib/copy";
import { readResumeBookId } from "@/lib/resume-reading";
import type { NavSection } from "@/components/library/types";

function OpeningShell() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-4 text-ink">
      <div className="flex items-center gap-3 rounded-2xl border border-rule bg-paper-raised px-5 py-4 text-sm text-ink-soft shadow-paper">
        <span className="inline-block h-2 w-2 animate-pulse-soft rounded-full bg-accent" />
        {copy.auth.opening}
      </div>
    </main>
  );
}

export function LibraryHome() {
  const router = useRouter();
  const [resumeBookId] = useState(readResumeBookId);
  const catalog = useLibraryCatalog();
  const blurb = useBlurbModal();
  const { signOut } = useAuth();

  const handleNavigate = useCallback(
    (section: NavSection) => {
      catalog.setActiveSection(section);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [catalog],
  );

  useEffect(() => {
    if (resumeBookId) router.replace(`/book/${resumeBookId}`);
  }, [resumeBookId, router]);

  if (resumeBookId || catalog.initialLoading) {
    return <OpeningShell />;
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

        <div className="mx-auto w-full flex-1 space-y-12 px-5 py-10 md:space-y-16 md:px-10 md:py-14">
          {catalog.lastReadBook && catalog.activeSection === "catalog" && !catalog.filtersActive ? (
            <div className="max-w-3xl">
              <ContinueHero book={catalog.lastReadBook} />
            </div>
          ) : null}

          <section aria-labelledby="catalog-heading" className="space-y-6 md:space-y-8">
            <div className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
                {isContinue ? copy.library.continueKicker : copy.library.catalogKicker}
              </p>
              <h1
                id="catalog-heading"
                className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
              >
                {isContinue ? copy.library.continueTitle : copy.library.catalogTitle}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-ink-muted">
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

            <div className="pt-4 md:pt-6">
              {catalog.catalogLoading ? (
                <CatalogSkeleton
                  count={catalog.viewMode === "grid" ? 8 : 12}
                  view={catalog.viewMode}
                />
              ) : catalog.books.length === 0 ? (
                <CatalogEmpty
                  reason={emptyReason}
                  onScan={catalog.triggerScan}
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
            </div>
          </section>
        </div>
      </div>

      <MobileTabBar
        active={catalog.activeSection}
        onNavigate={handleNavigate}
        continueCount={catalog.continueCount}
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
