import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { apiFetch } from "@/lib/api";
import {
  bookMatchesFilters,
  catalogErrorMessage,
  CATALOG_FETCH_TIMEOUT_MS,
  CATALOG_PAGE_SIZE,
  type CatalogListResult,
} from "@/lib/catalog/list";
import { copy, scanSummary } from "@/lib/copy";
import { inspectEpubUpload, MAX_EPUB_BYTES } from "@/lib/upload";

type LoadReason = "initial" | "filter" | "more" | "retry" | "scan";

type CatalogFilterState = {
  search: string;
  author: string;
  readStatus: ReadStatusFilter;
  sort: SortMode;
};

/** Identity of a filter combination, to tell whether `books` matches it. */
function filterKeyOf({ search, author, readStatus, sort }: CatalogFilterState): string {
  return JSON.stringify([search.trim(), author, readStatus, sort]);
}

export function useLibraryCatalog() {
  const [books, setBooks] = useState<CatalogBook[]>([]);
  const [continueBooks, setContinueBooks] = useState<CatalogBook[]>([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [matchedTotal, setMatchedTotal] = useState(0);
  const [authors, setAuthors] = useState<string[]>([]);
  const [settings, setSettings] = useState<CatalogSettings | null>(null);
  const [search, setSearch] = useState("");
  const [author, setAuthor] = useState("");
  const [readStatus, setReadStatus] = useState<ReadStatusFilter>("all");
  const [sort, setSort] = useState<SortMode>("author");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [activeSection, setActiveSection] = useState<NavSection>("catalog");
  const [initialLoading, setInitialLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [scanning, setScanning] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  // Filter key the current `books` were loaded for (null before the first load).
  const [loadedFilterKey, setLoadedFilterKey] = useState<string | null>(null);
  const [scanFeedback, setScanFeedback] = useState<FeedbackState>({ kind: "idle" });
  const [clearingProgressId, setClearingProgressId] = useState<string | null>(null);
  const [togglingReadId, setTogglingReadId] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const replaceInFlightRef = useRef(0);
  const moreInFlightRef = useRef(0);
  const skipFilterFetch = useRef(true);
  const filtersRef = useRef({ search, author, readStatus, sort });
  const pageRef = useRef(1);
  const hasMoreRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const catalogLoadingRef = useRef(false);

  useEffect(() => {
    filtersRef.current = { search, author, readStatus, sort };
  }, [author, readStatus, search, sort]);

  useEffect(() => {
    pageRef.current = page;
    hasMoreRef.current = hasMore;
    loadingMoreRef.current = loadingMore;
    catalogLoadingRef.current = catalogLoading;
  }, [catalogLoading, hasMore, loadingMore, page]);

  const loadPage = useCallback(
    async ({
      page: nextPage,
      append,
    }: {
      page: number;
      append: boolean;
      reason: LoadReason;
    }): Promise<CatalogListResult | null> => {
      const requestId = ++requestIdRef.current;
      const requestFilterKey = filterKeyOf(filtersRef.current);
      const {
        search: searchTerm,
        author: authorFilter,
        readStatus: readStatusFilter,
        sort: sortMode,
      } = filtersRef.current;

      if (append) {
        moreInFlightRef.current += 1;
        setLoadingMore(true);
        loadingMoreRef.current = true;
      } else {
        replaceInFlightRef.current += 1;
        setCatalogLoading(true);
        catalogLoadingRef.current = true;
      }

      const params = new URLSearchParams();
      if (searchTerm.trim()) params.set("search", searchTerm.trim());
      if (authorFilter) params.set("author", authorFilter);
      params.set("read", readStatusFilter);
      params.set("sort", sortMode);
      params.set("page", String(nextPage));
      params.set("limit", String(CATALOG_PAGE_SIZE));

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), CATALOG_FETCH_TIMEOUT_MS);

      try {
        const response = await apiFetch(`/api/library/books?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = (await response.json()) as CatalogListResult;
        if (requestId !== requestIdRef.current) return null;

        setBooks((previous) => (append ? [...previous, ...data.books] : data.books));
        setContinueBooks(data.continueBooks);
        setAuthors(data.authors);
        setMatchedTotal(data.total);
        setTotalBooks(data.catalogTotal);
        setPage(data.page);
        setHasMore(data.hasMore);
        setCatalogError(null);
        setLoadedFilterKey(requestFilterKey);
        return data;
      } catch (error) {
        if (requestId !== requestIdRef.current) return null;
        setCatalogError(
          catalogErrorMessage(error, {
            failed: copy.scan.loadFailed,
            timeout: copy.scan.loadTimeout,
          }),
        );
        return null;
      } finally {
        window.clearTimeout(timeoutId);
        if (append) {
          moreInFlightRef.current = Math.max(0, moreInFlightRef.current - 1);
        } else {
          replaceInFlightRef.current = Math.max(0, replaceInFlightRef.current - 1);
        }
        const replacing = replaceInFlightRef.current > 0;
        const appending = moreInFlightRef.current > 0;
        setCatalogLoading(replacing);
        setLoadingMore(appending);
        catalogLoadingRef.current = replacing;
        loadingMoreRef.current = appending;
      }
    },
    [],
  );

  const refreshSettings = useCallback(async () => {
    try {
      const response = await apiFetch("/api/library/settings");
      if (!response.ok) {
        throw new Error(`Settings request failed with ${response.status}`);
      }
      const data = (await response.json()) as CatalogSettings;
      setSettings(data);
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
      title: copy.scan.progressTitle,
      message: copy.scan.progressMessage,
    });
    try {
      const response = await apiFetch("/api/library/scan", { method: "POST" });
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(text || `Scan failed with ${response.status}`);
      }
      const data = (await response.json()) as ScanResult;
      setScanFeedback({
        kind: data.failed > 0 ? "info" : "success",
        title: data.failed > 0 ? copy.scan.partialTitle : copy.scan.successTitle,
        message: scanSummary(data),
      });
      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setScanFeedback({
        kind: "error",
        title: copy.scan.failedTitle,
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
      try {
        const [, bookData] = await Promise.all([
          refreshSettings(),
          loadPage({ page: 1, append: false, reason: "initial" }),
        ]);
        if (cancelled) return;
        if (bookData && bookData.catalogTotal === 0) {
          setScanFeedback({
            kind: "info",
            title: copy.scan.buildingTitle,
            message: copy.scan.buildingMessage,
          });
          const scan = await runScan();
          if (scan && scan.scanned > 0) {
            await loadPage({ page: 1, append: false, reason: "scan" });
          }
        }
      } finally {
        setInitialLoading(false);
        if (!cancelled) {
          setHasLoaded(true);
        }
      }
    };

    void runInitialLoad();
    return () => {
      cancelled = true;
      requestIdRef.current += 1;
    };
  }, [loadPage, refreshSettings, runScan]);

  useEffect(() => {
    if (!hasLoaded) return;
    if (skipFilterFetch.current) {
      skipFilterFetch.current = false;
      return;
    }

    const fetchTimer = window.setTimeout(() => {
      void loadPage({ page: 1, append: false, reason: "filter" });
    }, 180);

    return () => {
      window.clearTimeout(fetchTimer);
      requestIdRef.current += 1;
    };
  }, [author, hasLoaded, loadPage, readStatus, search, sort]);

  const retryCatalog = useCallback(() => {
    setCatalogError(null);
    void loadPage({ page: 1, append: false, reason: "retry" });
  }, [loadPage]);

  const loadMore = useCallback(() => {
    if (!hasMoreRef.current || loadingMoreRef.current || catalogLoadingRef.current) return;
    void loadPage({ page: pageRef.current + 1, append: true, reason: "more" });
  }, [loadPage]);

  const triggerScan = useCallback(async () => {
    const scan = await runScan();
    if (scan) {
      await loadPage({ page: 1, append: false, reason: "scan" });
    }
  }, [loadPage, runScan]);

  const triggerUpload = useCallback(
    async (file: File) => {
      const issue = inspectEpubUpload(file);
      if (issue === "not-epub") {
        setScanFeedback({
          kind: "error",
          title: copy.scan.uploadFailedTitle,
          message: copy.api.uploadNotEpub,
        });
        return;
      }
      if (issue === "too-large" || file.size > MAX_EPUB_BYTES) {
        setScanFeedback({
          kind: "error",
          title: copy.scan.uploadFailedTitle,
          message: copy.api.uploadTooLarge,
        });
        return;
      }
      if (issue === "empty" || issue === "missing") {
        setScanFeedback({
          kind: "error",
          title: copy.scan.uploadFailedTitle,
          message: issue === "empty" ? copy.api.uploadEmpty : copy.api.uploadMissing,
        });
        return;
      }

      setUploading(true);
      setScanFeedback({
        kind: "progress",
        title: copy.scan.uploadProgressTitle,
        message: copy.scan.uploadProgressMessage,
      });
      try {
        const body = new FormData();
        body.set("file", file);
        const response = await apiFetch("/api/library/upload", { method: "POST", body });
        if (!response.ok) {
          let message: string = copy.api.uploadFailed;
          try {
            const data = (await response.json()) as { error?: string };
            if (data.error) message = data.error;
          } catch {
            const text = await response.text().catch(() => "");
            if (text) message = text;
          }
          throw new Error(message);
        }
        const data = (await response.json()) as ScanResult & { filename?: string };
        setScanFeedback({
          kind: data.failed > 0 ? "info" : "success",
          title: data.failed > 0 ? copy.scan.partialTitle : copy.scan.uploadSuccessTitle,
          message: scanSummary(data),
        });
        await loadPage({ page: 1, append: false, reason: "scan" });
      } catch (error) {
        const message = error instanceof Error ? error.message : copy.api.uploadFailed;
        setScanFeedback({
          kind: "error",
          title: copy.scan.uploadFailedTitle,
          message,
        });
      } finally {
        setUploading(false);
      }
    },
    [loadPage],
  );

  const clearProgress = useCallback(async (bookId: string) => {
    setClearingProgressId(bookId);
    try {
      const response = await apiFetch(`/api/library/book/${bookId}/progress`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(`Delete failed with ${response.status}`);
      }
      const clear = (book: CatalogBook) =>
        book.id === bookId ? { ...book, progress: null } : book;
      setBooks((previous) => previous.map(clear));
      setContinueBooks((previous) => previous.filter((book) => book.id !== bookId));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setScanFeedback({
        kind: "error",
        title: copy.scan.progressRemoveFailed,
        message,
      });
    } finally {
      setClearingProgressId(null);
    }
  }, []);

  const toggleReadStatus = useCallback(
    async (bookId: string, isRead: boolean) => {
      setTogglingReadId(bookId);
      try {
        const response = await apiFetch(`/api/library/book/${bookId}/read`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isRead }),
        });
        if (!response.ok) {
          throw new Error(`Update failed with ${response.status}`);
        }
        const apply = (book: CatalogBook) => (book.id === bookId ? { ...book, isRead } : book);
        setBooks((previous) => {
          const updated = previous.map(apply);
          if (readStatus === "read" && !isRead) {
            return updated.filter((book) => book.id !== bookId);
          }
          if (readStatus === "unread" && isRead) {
            return updated.filter((book) => book.id !== bookId);
          }
          return updated;
        });
        setContinueBooks((previous) => previous.map(apply));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        setScanFeedback({
          kind: "error",
          title: copy.scan.readToggleFailed,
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
      return continueBooks.filter((book) =>
        bookMatchesFilters(book, { search, author, readStatus }),
      );
    }
    return books;
  }, [activeSection, author, books, continueBooks, readStatus, search]);

  const continueCount = continueBooks.length;

  const lastReadBook = continueBooks[0] ?? null;

  const filtersActive = Boolean(search.trim() || author || readStatus !== "all");

  // True from a filter change until results for it arrive (covers the input
  // debounce too), so the UI never presents stale or "empty" results as final.
  const resultsPending =
    activeSection === "catalog" &&
    !catalogError &&
    (initialLoading ||
      catalogLoading ||
      loadedFilterKey !== filterKeyOf({ search, author, readStatus, sort }));

  const clearFilters = useCallback(() => {
    setSearch("");
    setAuthor("");
    setReadStatus("all");
  }, []);

  return {
    books: visibleBooks,
    totalBooks,
    matchedTotal: activeSection === "continue" ? visibleBooks.length : matchedTotal,
    authors,
    settings,
    search,
    setSearch,
    author,
    setAuthor,
    readStatus,
    setReadStatus,
    sort,
    setSort,
    viewMode,
    setViewMode,
    activeSection,
    setActiveSection,
    initialLoading,
    catalogLoading,
    resultsPending,
    loadingMore,
    hasMore: activeSection === "catalog" && hasMore,
    scanning,
    uploading,
    catalogError,
    scanFeedback,
    setScanFeedback,
    clearingProgressId,
    togglingReadId,
    continueCount,
    lastReadBook,
    filtersActive,
    clearFilters,
    triggerScan,
    triggerUpload,
    retryCatalog,
    loadMore,
    clearProgress,
    toggleReadStatus,
    refreshSettings,
  };
}
