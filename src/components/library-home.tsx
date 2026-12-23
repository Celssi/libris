"use client";

import { useCallback, useState } from "react";
import { redirect } from "next/navigation";
import { BlurbDialog } from "@/components/library/blurb-dialog";
import { CatalogEmpty } from "@/components/library/catalog-empty";
import { CatalogError } from "@/components/library/catalog-error";
import { CatalogFilters } from "@/components/library/catalog-filters";
import { CatalogGrid } from "@/components/library/catalog-grid";
import { CatalogHeader } from "@/components/library/catalog-header";
import { CatalogSidebar } from "@/components/library/catalog-sidebar";
import { CatalogSettings } from "@/components/library/catalog-settings";
import { CatalogSkeleton } from "@/components/library/catalog-skeleton";
import { ContinueHero } from "@/components/library/continue-hero";
import { InfiniteScrollSentinel } from "@/components/library/infinite-scroll-sentinel";
import { MobileTabBar } from "@/components/library/mobile-tab-bar";
import { Button } from "@/components/ui/button";
import { StatusMessage } from "@/components/ui/status-message";
import { useAuth } from "@/context/AuthContext";
import { useBlurbModal } from "@/hooks/use-blurb-modal";
import { useLibraryCatalog } from "@/hooks/use-library-catalog";
import { copy } from "@/lib/copy";
import { takeResumeBookId } from "@/lib/resume-reading";
import type { CatalogBook, FeedbackState, NavSection } from "@/components/library/types";

type LibraryCatalog = ReturnType<typeof useLibraryCatalog>;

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

function scanFeedbackTone(kind: Exclude<FeedbackState["kind"], "idle">) {
  if (kind === "success") return "success" as const;
  if (kind === "error") return "danger" as const;
  if (kind === "progress") return "progress" as const;
  return "info" as const;
}

function emptyCatalogReason(
  filtersActive: boolean,
  isContinue: boolean,
): "no-matches" | "no-progress" | "no-books" {
  if (filtersActive) return "no-matches";
  if (isContinue) return "no-progress";
  return "no-books";
}

function CatalogIntro({ section }: { section: NavSection }) {
  const kicker =
    section === "continue"
      ? copy.library.continueKicker
      : section === "settings"
        ? copy.library.settingsKicker
        : copy.library.catalogKicker;
  const title =
    section === "continue"
      ? copy.library.continueTitle
      : section === "settings"
        ? copy.library.settingsTitle
        : copy.library.catalogTitle;
  const lead =
    section === "continue"
      ? copy.library.continueLead
      : section === "settings"
        ? copy.library.settingsLead
        : copy.library.catalogLead;

  return (
    <div className="space-y-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
        {kicker}
      </p>
      <h1
        id="catalog-heading"
        className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
      >
        {title}
      </h1>
      <p className="max-w-xl text-sm leading-relaxed text-ink-muted">{lead}</p>
    </div>
  );
}

function CatalogAlerts({ catalog }: { catalog: LibraryCatalog }) {
  return (
    <>
      {catalog.scanFeedback.kind !== "idle" ? (
        <StatusMessage
          tone={scanFeedbackTone(catalog.scanFeedback.kind)}
          title={catalog.scanFeedback.title}
          onDismiss={() => catalog.setScanFeedback({ kind: "idle" })}
          dismissLabel={copy.library.closeNotice}
        >
          {catalog.scanFeedback.message}
        </StatusMessage>
      ) : null}
      {catalog.catalogError && catalog.books.length > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <StatusMessage tone="danger" title={copy.library.catalogError} className="flex-1">
            {catalog.catalogError}
          </StatusMessage>
          <Button
            type="button"
            variant="outline"
            onClick={catalog.retryCatalog}
            disabled={catalog.catalogLoading}
          >
            {catalog.catalogLoading ? copy.library.retrying : copy.library.retry}
          </Button>
        </div>
      ) : null}
    </>
  );
}

function CatalogPagedGrid({
  catalog,
  onShowInfo,
  infoLoadingId,
}: {
  catalog: LibraryCatalog;
  onShowInfo: (book: CatalogBook) => void;
  infoLoadingId: string | null;
}) {
  return (
    <div className="space-y-8">
      <CatalogGrid
        books={catalog.books}
        view={catalog.viewMode}
        onClearProgress={catalog.clearProgress}
        clearingProgressId={catalog.clearingProgressId}
        onToggleRead={catalog.toggleReadStatus}
        readToggleLoadingId={catalog.togglingReadId}
        onShowInfo={onShowInfo}
        infoLoadingId={infoLoadingId}
      />
      {catalog.hasMore ? (
        <div className="flex flex-col items-center gap-3">
          <InfiniteScrollSentinel
            onVisible={catalog.loadMore}
            disabled={
              catalog.loadingMore || catalog.catalogLoading || Boolean(catalog.catalogError)
            }
          />
          {catalog.loadingMore ? (
            <CatalogSkeleton count={catalog.viewMode === "grid" ? 4 : 6} view={catalog.viewMode} />
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={catalog.loadMore}
              disabled={catalog.catalogLoading}
            >
              {copy.library.loadMore}
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}

function CatalogBookArea({
  catalog,
  onShowInfo,
  infoLoadingId,
}: {
  catalog: LibraryCatalog;
  onShowInfo: (book: CatalogBook) => void;
  infoLoadingId: string | null;
}) {
  const empty = catalog.books.length === 0;

  if (empty && catalog.catalogError && !catalog.catalogLoading) {
    return (
      <CatalogError
        message={catalog.catalogError}
        onRetry={catalog.retryCatalog}
        retrying={catalog.catalogLoading}
      />
    );
  }

  // Until results for the current filters have arrived, never show the
  // empty state ("Hylly on tyhjä") - it would flash during loading.
  if (empty && catalog.resultsPending) {
    return (
      <output className="block">
        <span className="sr-only">{copy.library.loadingBooks}</span>
        <CatalogSkeleton count={catalog.viewMode === "grid" ? 8 : 12} view={catalog.viewMode} />
      </output>
    );
  }

  if (empty) {
    return (
      <CatalogEmpty
        reason={emptyCatalogReason(catalog.filtersActive, catalog.activeSection === "continue")}
        onScan={() => void catalog.triggerScan()}
        onUpload={(file) => void catalog.triggerUpload(file)}
        onClearFilters={catalog.filtersActive ? catalog.clearFilters : undefined}
        scanning={catalog.scanning}
        uploading={catalog.uploading}
      />
    );
  }

  return (
    <div
      aria-busy={catalog.resultsPending || undefined}
      className={catalog.resultsPending ? "opacity-60 transition-opacity" : "transition-opacity"}
    >
      <CatalogPagedGrid catalog={catalog} onShowInfo={onShowInfo} infoLoadingId={infoLoadingId} />
    </div>
  );
}

export function LibraryHome() {
  const [resumeBookId] = useState(takeResumeBookId);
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

  if (resumeBookId) {
    redirect(`/book/${resumeBookId}`);
  }

  if (catalog.initialLoading) {
    return <OpeningShell />;
  }

  const showContinueHero =
    catalog.lastReadBook !== null && catalog.activeSection === "catalog" && !catalog.filtersActive;
  const isSettings = catalog.activeSection === "settings";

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
          onUpload={(file) => void catalog.triggerUpload(file)}
          scanning={catalog.scanning}
          uploading={catalog.uploading}
          showCatalogTools={!isSettings}
        />

        <div className="mx-auto w-full flex-1 space-y-12 px-5 py-10 md:space-y-16 md:px-10 md:py-14">
          {showContinueHero && catalog.lastReadBook ? (
            <div className="max-w-3xl">
              <ContinueHero book={catalog.lastReadBook} />
            </div>
          ) : null}

          <section aria-labelledby="catalog-heading" className="space-y-6 md:space-y-8">
            <CatalogIntro section={catalog.activeSection} />
            <CatalogAlerts catalog={catalog} />

            {isSettings ? (
              <CatalogSettings
                onScan={() => void catalog.triggerScan()}
                onUpload={(file) => void catalog.triggerUpload(file)}
                scanning={catalog.scanning}
                uploading={catalog.uploading}
              />
            ) : (
              <>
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
                  visibleCount={catalog.matchedTotal}
                />

                <div className="pt-4 md:pt-6">
                  <CatalogBookArea
                    catalog={catalog}
                    onShowInfo={blurb.open}
                    infoLoadingId={blurb.loadingBookId}
                  />
                </div>
              </>
            )}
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
