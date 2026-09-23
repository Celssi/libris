import { useCallback, useEffect, useMemo, useState } from "react";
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
import { copy, deleteSuccessMessage, scanSummary } from "@/lib/copy";

type BooksResponse = {
  books: CatalogBook[];
  authors: string[];
};

export function useLibraryCatalog() {
  const [books, setBooks] = useState<CatalogBook[]>([]);
  const [totalBooks, setTotalBooks] = useState(0);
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
  const [scanning, setScanning] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [scanFeedback, setScanFeedback] = useState<FeedbackState>({ kind: "idle" });
  const [clearingProgressId, setClearingProgressId] = useState<string | null>(null);
  const [togglingReadId, setTogglingReadId] = useState<string | null>(null);
  const [deletingBooks, setDeletingBooks] = useState(false);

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
        const response = await apiFetch(`/api/library/books?${params.toString()}`);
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
        const message = error instanceof Error ? error.message : "";
        setCatalogError(`${copy.scan.loadFailed} ${message}`.trim());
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
      const response = await apiFetch("/api/library/books");
      if (!response.ok) return;
      const data = (await response.json()) as BooksResponse;
      setTotalBooks(data.books.length);
    } catch {
      // total is a nicety
    }
  }, []);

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
          title: copy.scan.buildingTitle,
          message: copy.scan.buildingMessage,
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
      try {
        await refreshBooks();
      } finally {
        setCatalogLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(loadingTimer);
      clearTimeout(fetchTimer);
    };
  }, [hasLoaded, refreshBooks]);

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
      const response = await apiFetch(`/api/library/book/${bookId}/progress`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(`Delete failed with ${response.status}`);
      }
      setBooks((previous) =>
        previous.map((book) => (book.id === bookId ? { ...book, progress: null } : book)),
      );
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
          title: copy.scan.readToggleFailed,
          message,
        });
      } finally {
        setTogglingReadId(null);
      }
    },
    [readStatus],
  );

  const deleteBooks = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return 0;
      setDeletingBooks(true);
      try {
        const response = await apiFetch("/api/library/books/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids }),
        });
        if (!response.ok) {
          throw new Error(`Delete failed with ${response.status}`);
        }
        const data = (await response.json()) as { deleted: string[]; failed: string[] };
        if (data.failed.length > 0 && data.deleted.length === 0) {
          throw new Error(copy.scan.deleteFailed);
        }
        if (data.deleted.length > 0) {
          await refreshBooks();
          await refreshTotalBooks();
        }
        setScanFeedback({
          kind: data.failed.length > 0 ? "info" : "success",
          title: copy.scan.deleteSuccessTitle,
          message: deleteSuccessMessage(data.deleted.length),
        });
        return data.deleted.length;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        setScanFeedback({
          kind: "error",
          title: copy.scan.deleteFailed,
          message,
        });
        return 0;
      } finally {
        setDeletingBooks(false);
      }
    },
    [refreshBooks, refreshTotalBooks],
  );

  const visibleBooks = useMemo(() => {
    if (activeSection === "continue") {
      return books.filter((b) => b.progress !== null);
    }
    return books;
  }, [activeSection, books]);

  const continueCount = useMemo(() => books.filter((b) => b.progress !== null).length, [books]);

  const lastReadBook = useMemo(() => {
    const inProgress = books.filter((book) => book.progress !== null);
    if (inProgress.length === 0) return null;
    return inProgress.reduce((latest, book) => {
      const latestAt = latest.progress?.updatedAt ?? "";
      const bookAt = book.progress?.updatedAt ?? "";
      return bookAt > latestAt ? book : latest;
    });
  }, [books]);

  const filtersActive = Boolean(search.trim() || author || readStatus !== "all");

  const clearFilters = useCallback(() => {
    setSearch("");
    setAuthor("");
    setReadStatus("all");
  }, []);

  return {
    books: visibleBooks,
    totalBooks,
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
    scanning,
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
    clearProgress,
    toggleReadStatus,
    deleteBooks,
    deletingBooks,
    refreshSettings,
  };
}
