"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Star } from "lucide-react";
import { CatalogEmpty } from "@/components/library/catalog-empty";
import { CatalogFilters } from "@/components/library/catalog-filters";
import { CatalogGrid } from "@/components/library/catalog-grid";
import { CatalogHeader } from "@/components/library/catalog-header";
import { CatalogSidebar } from "@/components/library/catalog-sidebar";
import { CatalogSkeleton } from "@/components/library/catalog-skeleton";
import { SettingsPanel } from "@/components/library/settings-panel";
import { StatusMessage } from "@/components/ui/status-message";
import { stripReadingOrderPrefix } from "@/lib/title";
import type {
  CatalogBook,
  CatalogSettings,
  FeedbackState,
  NavSection,
  ReadStatusFilter,
  ScanResult,
  SortMode,
  ViewMode,
} from "@/components/library/types";

type BooksResponse = {
  books: CatalogBook[];
  authors: string[];
};

type BlurbResponse = {
  blurb: string | null;
  source: string | null;
  via: "isbn" | "search" | null;
  openLibraryRating: number | null;
  openLibraryRatingsCount: number | null;
  openLibraryWorkKey: string | null;
  googleRating: number | null;
  googleRatingsCount: number | null;
  googleRatingVia: "isbn" | "search" | null;
  googleInfoLink: string | null;
};

type ValidateResponse =
  | { valid: true; epubCount: number; resolvedPath: string }
  | { valid: false; reason: string };

function splitBlurbIntoParagraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}

export function LibraryHome() {
  const [books, setBooks] = useState<CatalogBook[]>([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [authors, setAuthors] = useState<string[]>([]);
  const [settings, setSettings] = useState<CatalogSettings | null>(null);
  const [libraryDirInput, setLibraryDirInput] = useState("");
  const [search, setSearch] = useState("");
  const [author, setAuthor] = useState("");
  const [readStatus, setReadStatus] = useState<ReadStatusFilter>("all");
  const [sort, setSort] = useState<SortMode>("author");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [activeSection, setActiveSection] = useState<NavSection>("catalog");
  const [initialLoading, setInitialLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [scanFeedback, setScanFeedback] = useState<FeedbackState>({ kind: "idle" });
  const [settingsFeedback, setSettingsFeedback] = useState<FeedbackState>({ kind: "idle" });
  const [validating, setValidating] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [clearingProgressId, setClearingProgressId] = useState<string | null>(null);
  const [togglingReadId, setTogglingReadId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [blurbBook, setBlurbBook] = useState<CatalogBook | null>(null);
  const [blurbText, setBlurbText] = useState<string | null>(null);
  const [blurbError, setBlurbError] = useState<string | null>(null);
  const [openLibraryRating, setOpenLibraryRating] = useState<number | null>(null);
  const [openLibraryRatingsCount, setOpenLibraryRatingsCount] = useState<number | null>(null);
  const [openLibraryWorkKey, setOpenLibraryWorkKey] = useState<string | null>(null);
  const [googleRating, setGoogleRating] = useState<number | null>(null);
  const [googleRatingsCount, setGoogleRatingsCount] = useState<number | null>(null);
  const [googleInfoLink, setGoogleInfoLink] = useState<string | null>(null);
  const [loadingBlurbBookId, setLoadingBlurbBookId] = useState<string | null>(null);
  const displayBlurbTitle = blurbBook ? stripReadingOrderPrefix(blurbBook.title) : "";

  const settingsRef = useRef<HTMLDivElement>(null);

  const fetchBooks = useCallback(
    async ({
      searchTerm,
      authorFilter,
      readStatusFilter,
      sortMode,
    }: {
      searchTerm: string;
      authorFilter: string;
      readStatusFilter: ReadStatusFilter;
      sortMode: SortMode;
    }) => {
      const params = new URLSearchParams();
      if (searchTerm.trim()) params.set("search", searchTerm.trim());
      if (authorFilter) params.set("author", authorFilter);
      params.set("read", readStatusFilter);
      params.set("sort", sortMode);

      try {
        const response = await fetch(`/api/library/books?${params.toString()}`);
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = (await response.json()) as BooksResponse;
        setBooks(data.books);
        setAuthors(data.authors);
        if (!searchTerm && !authorFilter && readStatusFilter === "all") {
          setTotalBooks(data.books.length);
        }
        setCatalogError(null);
        return data;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        setCatalogError(`Could not load books. ${message}`);
        return { books: [], authors: [] } satisfies BooksResponse;
      }
    },
    [],
  );

  const refreshBooks = useCallback(async () => {
    return fetchBooks({
      searchTerm: search,
      authorFilter: author,
      readStatusFilter: readStatus,
      sortMode: sort,
    });
  }, [author, fetchBooks, readStatus, search, sort]);

  const refreshTotalBooks = useCallback(async () => {
    try {
      const response = await fetch("/api/library/books");
      if (!response.ok) return;
      const data = (await response.json()) as BooksResponse;
      setTotalBooks(data.books.length);
    } catch {
      // swallow: total is a nicety
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const response = await fetch("/api/library/settings");
      if (!response.ok) {
        throw new Error(`Settings request failed with ${response.status}`);
      }
      const data = (await response.json()) as CatalogSettings;
      setSettings(data);
      setLibraryDirInput((previous) => (previous ? previous : data.libraryDir));
      return data;
    } catch {
      setSettings(null);
      return null;
    }
  }, []);

  const runScan = useCallback(async (): Promise<ScanResult | null> => {
    setScanning(true);
    setScanFeedback({
      kind: "progress",
      title: "Scanning library...",
      message: "Reading EPUB metadata from your folder.",
    });
    try {
      const response = await fetch("/api/library/scan", { method: "POST" });
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(text || `Scan failed with ${response.status}`);
      }
      const data = (await response.json()) as ScanResult;
      const summary = `${data.inserted} added, ${data.updated} updated, ${data.removed} removed · ${data.scanned} scanned.`;
      setScanFeedback({
        kind: "success",
        title: "Library updated",
        message: summary,
      });
      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setScanFeedback({
        kind: "error",
        title: "Scan failed",
        message,
      });
      return null;
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const runInitialLoad = async () => {
      setInitialLoading(true);
      const [, bookData] = await Promise.all([
        refreshSettings(),
        fetchBooks({
          searchTerm: "",
          authorFilter: "",
          readStatusFilter: "all",
          sortMode: "author",
        }),
      ]);

      if (cancelled) return;

      setTotalBooks(bookData.books.length);
      if (bookData.books.length === 0) {
        setScanFeedback({
          kind: "info",
          title: "Building your catalog",
          message: "No books indexed yet - running an automatic scan.",
        });
        const scan = await runScan();
        if (scan && scan.scanned > 0) {
          await fetchBooks({
            searchTerm: "",
            authorFilter: "",
            readStatusFilter: "all",
            sortMode: "author",
          });
          await refreshTotalBooks();
        }
      }

      if (cancelled) return;
      setHasLoaded(true);
      setInitialLoading(false);
    };

    void runInitialLoad();
    return () => {
      cancelled = true;
    };
  }, [fetchBooks, refreshSettings, refreshTotalBooks, runScan]);

  useEffect(() => {
    if (!hasLoaded) return;
    const loadingTimer = setTimeout(() => {
      setCatalogLoading(true);
    }, 0);
    const fetchTimer = setTimeout(async () => {
      await refreshBooks();
      setCatalogLoading(false);
    }, 180);
    return () => {
      clearTimeout(loadingTimer);
      clearTimeout(fetchTimer);
    };
  }, [hasLoaded, refreshBooks]);

  const openSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const handleNavigate = useCallback((section: NavSection) => {
    setMobileNavOpen(false);
    if (section === "settings") {
      setSettingsOpen(true);
      return;
    }
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSettingsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [settingsOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!blurbBook) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setBlurbBook(null);
        setBlurbText(null);
        setBlurbError(null);
        setOpenLibraryRating(null);
        setOpenLibraryRatingsCount(null);
        setOpenLibraryWorkKey(null);
        setGoogleRating(null);
        setGoogleRatingsCount(null);
        setGoogleInfoLink(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [blurbBook]);

  const validateSettings = useCallback(async (): Promise<boolean> => {
    setValidating(true);
    setSettingsFeedback({
      kind: "progress",
      title: "Validating folder...",
    });
    try {
      const response = await fetch("/api/library/settings/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ libraryDir: libraryDirInput }),
      });
      const data = (await response.json()) as ValidateResponse;

      if (data.valid) {
        setSettingsFeedback({
          kind: "success",
          title: "Folder looks good",
          message: `Found ${data.epubCount} EPUB ${data.epubCount === 1 ? "file" : "files"} at ${data.resolvedPath}.`,
        });
        return true;
      }
      setSettingsFeedback({
        kind: "error",
        title: "Folder not usable",
        message: data.reason,
      });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setSettingsFeedback({
        kind: "error",
        title: "Validation failed",
        message,
      });
      return false;
    } finally {
      setValidating(false);
    }
  }, [libraryDirInput]);

  const saveSettings = useCallback(async () => {
    const isValid = await validateSettings();
    if (!isValid) return;
    setSavingSettings(true);
    try {
      const response = await fetch("/api/library/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ libraryDir: libraryDirInput }),
      });
      if (!response.ok) {
        throw new Error(`Save failed with ${response.status}`);
      }
      const data = (await response.json()) as CatalogSettings;
      setSettings(data);
      setSettingsFeedback({
        kind: "success",
        title: "Settings saved",
        message: "Run a scan to index the new folder.",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setSettingsFeedback({
        kind: "error",
        title: "Could not save",
        message,
      });
    } finally {
      setSavingSettings(false);
    }
  }, [libraryDirInput, validateSettings]);

  const triggerScan = useCallback(async () => {
    const scan = await runScan();
    if (scan) {
      await refreshBooks();
      await refreshTotalBooks();
    }
  }, [refreshBooks, refreshTotalBooks, runScan]);

  const clearProgress = useCallback(async (bookId: string) => {
    setClearingProgressId(bookId);
    try {
      const response = await fetch(`/api/library/book/${bookId}/progress`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(`Delete failed with ${response.status}`);
      }

      setBooks((previous) =>
        previous.map((book) =>
          book.id === bookId
            ? {
                ...book,
                progress: null,
              }
            : book,
        ),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setScanFeedback({
        kind: "error",
        title: "Could not remove progress",
        message,
      });
    } finally {
      setClearingProgressId(null);
    }
  }, []);

  const openBookInfo = useCallback(async (book: CatalogBook) => {
    setBlurbBook(book);
    setBlurbText(null);
    setBlurbError(null);
    setOpenLibraryRating(null);
    setOpenLibraryRatingsCount(null);
    setOpenLibraryWorkKey(null);
    setGoogleRating(null);
    setGoogleRatingsCount(null);
    setGoogleInfoLink(null);
    setLoadingBlurbBookId(book.id);

    try {
      const response = await fetch(`/api/library/book/${book.id}/blurb`);
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? `Request failed with ${response.status}`);
      }
      const data = (await response.json()) as BlurbResponse;
      setBlurbText(data.blurb);
      setOpenLibraryRating(data.openLibraryRating);
      setOpenLibraryRatingsCount(data.openLibraryRatingsCount);
      setOpenLibraryWorkKey(data.openLibraryWorkKey);
      setGoogleRating(data.googleRating);
      setGoogleRatingsCount(data.googleRatingsCount);
      setGoogleInfoLink(data.googleInfoLink);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setBlurbError(message);
    } finally {
      setLoadingBlurbBookId((current) => (current === book.id ? null : current));
    }
  }, []);

  const closeBookInfo = useCallback(() => {
    setBlurbBook(null);
    setBlurbText(null);
    setBlurbError(null);
    setOpenLibraryRating(null);
    setOpenLibraryRatingsCount(null);
    setOpenLibraryWorkKey(null);
    setGoogleRating(null);
    setGoogleRatingsCount(null);
    setGoogleInfoLink(null);
  }, []);

  const toggleReadStatus = useCallback(
    async (bookId: string, isRead: boolean) => {
      setTogglingReadId(bookId);
      try {
        const response = await fetch(`/api/library/book/${bookId}/read`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isRead }),
        });
        if (!response.ok) {
          throw new Error(`Update failed with ${response.status}`);
        }

        setBooks((previous) => {
          const updated = previous.map((book) => (book.id === bookId ? { ...book, isRead } : book));
          if (readStatus === "read" && !isRead) {
            return updated.filter((book) => book.id !== bookId);
          }
          if (readStatus === "unread" && isRead) {
            return updated.filter((book) => book.id !== bookId);
          }
          return updated;
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        setScanFeedback({
          kind: "error",
          title: "Could not update read status",
          message,
        });
      } finally {
        setTogglingReadId(null);
      }
    },
    [readStatus],
  );

  const visibleBooks = useMemo(() => {
    if (activeSection === "continue") {
      return books.filter((b) => b.progress !== null);
    }
    return books;
  }, [activeSection, books]);

  const continueCount = useMemo(() => books.filter((b) => b.progress !== null).length, [books]);

  const filtersActive = Boolean(search.trim() || author || readStatus !== "all");

  const clearFilters = useCallback(() => {
    setSearch("");
    setAuthor("");
    setReadStatus("all");
  }, []);

  if (initialLoading) {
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
        active={activeSection}
        onNavigate={handleNavigate}
        totalBooks={totalBooks}
        continueCount={continueCount}
        libraryDir={settings?.libraryDir}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <CatalogHeader
          search={search}
          onSearchChange={setSearch}
          onScan={triggerScan}
          scanning={scanning}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenSettings={openSettings}
        />

        <div className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-5 py-8 md:px-8">
          <section aria-labelledby="catalog-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 pb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">
                  {activeSection === "continue" ? "Continue reading" : "Catalog"}
                </p>
                <h1
                  id="catalog-heading"
                  className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
                >
                  {activeSection === "continue"
                    ? "Pick up where you left off"
                    : "Your local library"}
                </h1>
                <p className="mt-1 max-w-xl text-sm text-ink-muted">
                  {activeSection === "continue"
                    ? "Books you've started reading, sorted by most recent activity."
                    : "Browse EPUBs indexed from your library folder. Open one to read, rescan when you add new files."}
                </p>
              </div>
            </div>

            {scanFeedback.kind !== "idle" ? (
              <StatusMessage
                tone={
                  scanFeedback.kind === "success"
                    ? "success"
                    : scanFeedback.kind === "error"
                      ? "danger"
                      : scanFeedback.kind === "progress"
                        ? "progress"
                        : "info"
                }
                title={scanFeedback.title}
                onDismiss={() => setScanFeedback({ kind: "idle" })}
                dismissLabel="Close notification"
              >
                {scanFeedback.message}
              </StatusMessage>
            ) : null}

            {catalogError ? (
              <StatusMessage tone="danger" title="Catalog error">
                {catalogError}
              </StatusMessage>
            ) : null}

            <div className={scanFeedback.kind !== "idle" ? "pt-3 pb-4" : "pb-4"}>
              <CatalogFilters
                author={author}
                authors={authors}
                onAuthorChange={setAuthor}
                readStatus={readStatus}
                onReadStatusChange={setReadStatus}
                sort={sort}
                onSortChange={setSort}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                totalCount={totalBooks}
                visibleCount={visibleBooks.length}
              />
            </div>

            {catalogLoading ? (
              <CatalogSkeleton count={viewMode === "grid" ? 8 : 4} />
            ) : visibleBooks.length === 0 ? (
              <CatalogEmpty
                reason={
                  activeSection === "continue"
                    ? "no-matches"
                    : filtersActive
                      ? "no-matches"
                      : "no-books"
                }
                onScan={triggerScan}
                onOpenSettings={openSettings}
                onClearFilters={filtersActive ? clearFilters : undefined}
                scanning={scanning}
              />
            ) : (
              <CatalogGrid
                books={visibleBooks}
                view={viewMode}
                onClearProgress={clearProgress}
                clearingProgressId={clearingProgressId}
                onToggleRead={toggleReadStatus}
                readToggleLoadingId={togglingReadId}
                onShowInfo={openBookInfo}
                infoLoadingId={loadingBlurbBookId}
              />
            )}
          </section>

          <footer className="border-t border-rule pt-6 text-xs text-ink-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>Kirjasto · runs locally</p>
              {settings?.libraryDir ? (
                <p className="font-mono" title={settings.libraryDir}>
                  {settings.libraryDir}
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
              active={activeSection}
              onNavigate={handleNavigate}
              totalBooks={totalBooks}
              continueCount={continueCount}
              libraryDir={settings?.libraryDir}
              className="flex h-full bg-paper-raised"
            />
          </div>
        </div>
      ) : null}
      {settingsOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Settings"
          onMouseDown={() => setSettingsOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="absolute right-4 top-4 z-10 rounded-md border border-rule-strong bg-paper px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-paper-sunk hover:text-ink"
              onClick={() => setSettingsOpen(false)}
            >
              Close
            </button>
            <SettingsPanel
              ref={settingsRef}
              settings={settings}
              libraryDirInput={libraryDirInput}
              onLibraryDirChange={setLibraryDirInput}
              onValidate={validateSettings}
              onSave={saveSettings}
              feedback={settingsFeedback}
              validating={validating}
              saving={savingSettings}
            />
          </div>
        </div>
      ) : null}
      {blurbBook ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`About ${displayBlurbTitle}`}
          onMouseDown={closeBookInfo}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-rule bg-paper-raised shadow-raised"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="absolute right-4 top-4 z-10 rounded-md border border-rule-strong bg-paper px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-paper-sunk hover:text-ink"
              onClick={closeBookInfo}
            >
              Close
            </button>
            <div className="flex max-h-[78vh] flex-col">
              <div className="border-b border-rule px-6 pb-4 pt-6 pr-24">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">
                  Book details
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold leading-tight text-ink">
                  {displayBlurbTitle}
                </h2>
                <p className="mt-1 text-base text-ink-muted">{blurbBook.author}</p>
              </div>

              <div className="space-y-6 overflow-y-auto px-6 py-5">
                {loadingBlurbBookId === blurbBook.id ? (
                  <div className="rounded-lg border border-rule bg-paper p-4 text-sm text-ink-muted">
                    Fetching blurb and scores...
                  </div>
                ) : blurbError ? (
                  <StatusMessage tone="danger" title="Could not fetch details">
                    {blurbError}
                  </StatusMessage>
                ) : (
                  <div className="space-y-8">
                    <div className="rounded-lg border border-rule bg-paper p-4 text-sm text-ink">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                        Ratings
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
                            {openLibraryRatingsCount === 1 ? "rating" : "ratings"} on Open Library)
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
                            ({googleRatingsCount ?? 0}{" "}
                            {googleRatingsCount === 1 ? "rating" : "ratings"})
                          </span>
                        </p>
                      ) : (
                        <p className="mt-2 text-ink-muted">
                          Rating not available for this edition.
                        </p>
                      )}

                      {openLibraryWorkKey ? (
                        <a
                          href={`https://openlibrary.org${openLibraryWorkKey}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 flex w-fit items-center gap-1.5 font-medium text-accent-ink underline underline-offset-2"
                        >
                          Open in Open Library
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
                          Open in Google Books
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>

                    <div className="pt-8">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                        Blurb
                      </p>
                      {blurbText ? (
                        <div className="space-y-4 text-base leading-8 text-ink">
                          {splitBlurbIntoParagraphs(blurbText).map((paragraph, index) => (
                            <p key={`${blurbBook.id}-paragraph-${index}`}>{paragraph}</p>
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
