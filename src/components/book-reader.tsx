"use client";

import type { Rendition } from "epubjs";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BookOpen, RefreshCw } from "lucide-react";
import { ReactReaderStyle } from "react-reader";
import { Button } from "@/components/ui/button";
import { ReaderBookmarks } from "@/components/reader-bookmarks";
import { ReaderThemeSwitcher } from "@/components/reader-theme-switcher";
import { ReaderTtsControls } from "@/components/reader-tts-controls";
import { StatusMessage } from "@/components/ui/status-message";
import { useBookmarks } from "@/hooks/use-bookmarks";
import { stripReadingOrderPrefix } from "@/lib/title";
import type { ReaderTheme } from "@/lib/types";
import { cn } from "@/lib/utils";

const ReactReader = dynamic(() => import("react-reader").then((module) => module.ReactReader), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm text-ink-muted">Preparing reader...</div>
  ),
});

type Book = {
  id: string;
  title: string;
  author: string;
  language: string | null;
  seriesName?: string | null;
  seriesIndex?: string | null;
};

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; book: Book }
  | { kind: "not-found" }
  | { kind: "error"; message: string };

type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

const baseReaderStyles = {
  ...ReactReaderStyle,
  readerArea: {
    ...ReactReaderStyle.readerArea,
    maxWidth: 1200,
    margin: "0 auto",
  },
  reader: {
    ...ReactReaderStyle.reader,
    left: 110,
    right: 110,
  },
  tocArea: {
    ...ReactReaderStyle.tocArea,
    background: "#ece5db",
  },
  tocAreaButton: {
    ...ReactReaderStyle.tocAreaButton,
    color: "#4d4238",
    borderBottom: "1px solid #d9ccba",
    fontWeight: 500,
  },
  tocButtonBar: {
    ...ReactReaderStyle.tocButtonBar,
    background: "#8f7b64",
  },
};

const readerEpubOptions = {
  flow: "paginated" as const,
  spread: "none" as const,
  minSpreadWidth: 9_999,
};

const epubThemeStyles: Record<ReaderTheme, Record<string, Record<string, string>>> = {
  light: {
    body: { color: "#1a1612 !important", background: "#faf8f0 !important" },
    "a:link": { color: "#8f7b64 !important" },
  },
  dark: {
    body: { color: "#d4d0c8 !important", background: "#1c1b1a !important" },
    "a:link": { color: "#c9a96e !important" },
  },
  sepia: {
    body: { color: "#3d3229 !important", background: "#f5ead0 !important" },
    "a:link": { color: "#7a6040 !important" },
  },
};

const readerAreaBg: Record<ReaderTheme, string> = {
  light: "#faf8f0",
  dark: "#1c1b1a",
  sepia: "#f5ead0",
};

const tocTheme: Record<ReaderTheme, { bg: string; color: string; border: string; bar: string }> = {
  light: { bg: "#ece5db", color: "#4d4238", border: "#d9ccba", bar: "#8f7b64" },
  dark: { bg: "#2a2826", color: "#c4bfb8", border: "#3d3a37", bar: "#6b6257" },
  sepia: { bg: "#ede0c4", color: "#4d3f2c", border: "#d9c9a6", bar: "#8a7656" },
};

const headerThemeClass: Record<ReaderTheme, string> = {
  light: "bg-paper-raised/85 border-rule text-ink",
  dark: "bg-[#242321]/90 border-[#3d3a37] text-[#d4d0c8]",
  sepia: "bg-[#ede0c4]/90 border-[#d9c9a6] text-[#3d3229]",
};

const pageThemeClass: Record<ReaderTheme, string> = {
  light: "bg-paper text-ink",
  dark: "bg-[#1c1b1a] text-[#d4d0c8]",
  sepia: "bg-[#f5ead0] text-[#3d3229]",
};

export function BookReader({ id }: { id: string }) {
  const [loadState, setLoadState] = useState<LoadState>({ kind: "loading" });
  const [location, setLocation] = useState<string | null>(null);
  const [readerData, setReaderData] = useState<ArrayBuffer | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const applyingTtsLocationRef = useRef(false);
  const ttsActiveRef = useRef(false);
  const stopTtsRef = useRef<(() => void) | null>(null);
  const ttsHighlightCfiRef = useRef<string | null>(null);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const bm = useBookmarks(id);
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>("light");
  /** Saved CFI to apply once epub.js rendition exists (fixes restore-on-refresh race). */
  const pendingRestoreCfiRef = useRef<string | null>(null);

  const loadBook = useCallback(async () => {
    setLoadState({ kind: "loading" });
    setReaderData(null);
    try {
      const [bookResponse, progressResponse, contentResponse, settingsResponse] = await Promise.all(
        [
          fetch(`/api/library/book/${id}`),
          fetch(`/api/library/book/${id}/progress`),
          fetch(`/api/library/book/${id}/content`),
          fetch("/api/library/settings"),
        ],
      );

      if (bookResponse.status === 404) {
        setLoadState({ kind: "not-found" });
        return;
      }

      if (!bookResponse.ok) {
        throw new Error(`Book load failed (${bookResponse.status})`);
      }
      if (!contentResponse.ok) {
        throw new Error(`Book content failed (${contentResponse.status})`);
      }

      const bookData = (await bookResponse.json()) as { book: Book };
      const progressData = progressResponse.ok
        ? ((await progressResponse.json()) as { progress: { cfi: string } | null })
        : { progress: null };
      const content = await contentResponse.arrayBuffer();
      setReaderData(content);

      if (settingsResponse.ok) {
        const settings = (await settingsResponse.json()) as { readerTheme?: string };
        const valid: ReaderTheme[] = ["light", "dark", "sepia"];
        if (settings.readerTheme && valid.includes(settings.readerTheme as ReaderTheme)) {
          setReaderTheme(settings.readerTheme as ReaderTheme);
        }
      }

      const savedCfi = progressData.progress?.cfi ?? null;
      pendingRestoreCfiRef.current = savedCfi;
      setLocation(savedCfi);
      setLoadState({ kind: "ready", book: bookData.book });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setLoadState({ kind: "error", message });
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadBook();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadBook]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const updateDesktop = () => setIsDesktop(mediaQuery.matches);
    updateDesktop();
    mediaQuery.addEventListener("change", updateDesktop);
    return () => mediaQuery.removeEventListener("change", updateDesktop);
  }, []);

  const toc = tocTheme[readerTheme];
  const readerStyles = useMemo(
    () => ({
      ...baseReaderStyles,
      readerArea: {
        ...baseReaderStyles.readerArea,
        maxWidth: isDesktop ? 800 : "100%",
        width: "100%",
        marginLeft: "auto",
        marginRight: "auto",
        background: readerAreaBg[readerTheme],
        transition: "background 0.2s ease",
      },
      reader: {
        ...baseReaderStyles.reader,
        left: isDesktop ? 24 : 20,
        right: isDesktop ? 24 : 20,
        top: isDesktop ? 50 : 24,
        bottom: isDesktop ? 20 : 16,
      },
      tocArea: {
        ...baseReaderStyles.tocArea,
        left: 0,
        width: isDesktop ? 240 : baseReaderStyles.tocArea.width,
        background: toc.bg,
      },
      tocAreaButton: {
        ...baseReaderStyles.tocAreaButton,
        color: toc.color,
        borderBottom: `1px solid ${toc.border}`,
      },
      tocButtonBar: {
        ...baseReaderStyles.tocButtonBar,
        background: toc.bar,
      },
      tocButton: {
        ...baseReaderStyles.tocButton,
        display: isDesktop ? "none" : "block",
      },
      tocBackground: {
        ...baseReaderStyles.tocBackground,
        display: isDesktop ? "none" : "block",
      },
    }),
    [isDesktop, readerTheme, toc],
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const saveProgress = useCallback(
    async (cfi: string) => {
      setSaveState({ kind: "saving" });
      try {
        const response = await fetch(`/api/library/book/${id}/progress`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cfi }),
        });
        if (!response.ok) {
          throw new Error(`Save failed (${response.status})`);
        }
        setSaveState({ kind: "saved" });
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
          setSaveState({ kind: "idle" });
        }, 1500);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        setSaveState({ kind: "error", message });
      }
    },
    [id],
  );

  const applyProgressFromTts = useCallback(
    (cfi: string) => {
      applyingTtsLocationRef.current = true;
      setLocation(cfi);
      void saveProgress(cfi);
    },
    [saveProgress],
  );

  const applyEpubTheme = useCallback((rendition: Rendition, theme: ReaderTheme) => {
    for (const t of ["light", "dark", "sepia"] as const) {
      rendition.themes.register(t, epubThemeStyles[t]);
    }
    rendition.themes.select(theme);
  }, []);

  const changeReaderTheme = useCallback(
    (theme: ReaderTheme) => {
      setReaderTheme(theme);
      const rendition = renditionRef.current;
      if (rendition) applyEpubTheme(rendition, theme);
      void fetch("/api/library/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ readerTheme: theme }),
      });
    },
    [applyEpubTheme],
  );

  const clearTtsHighlight = useCallback(() => {
    const rendition = renditionRef.current;
    const prevCfi = ttsHighlightCfiRef.current;
    if (rendition && prevCfi) {
      try {
        rendition.annotations.remove(prevCfi, "highlight");
      } catch {
        /* annotation may already be gone */
      }
    }
    ttsHighlightCfiRef.current = null;
  }, []);

  const applyTtsHighlight = useCallback(
    (_startCfi: string, endCfi: string) => {
      const rendition = renditionRef.current;
      if (!rendition) return;

      clearTtsHighlight();

      try {
        rendition.annotations.highlight(endCfi, {}, undefined, "tts-highlight", {
          fill: "rgba(250, 204, 21, 0.4)",
          "fill-opacity": "0.4",
        });
        ttsHighlightCfiRef.current = endCfi;
      } catch {
        /* CFI may not be renderable in current view */
      }
    },
    [clearTtsHighlight],
  );

  if (loadState.kind === "loading") {
    return (
      <main className="grid min-h-screen place-items-center bg-paper text-ink">
        <div className="flex items-center gap-3 rounded-lg border border-rule bg-paper-raised px-5 py-4 text-sm text-ink-soft shadow-paper">
          <span className="inline-block h-2 w-2 animate-pulse-soft rounded-full bg-accent" />
          Loading reader...
        </div>
      </main>
    );
  }

  if (loadState.kind === "not-found") {
    return (
      <ReaderMessage
        title="Book not found"
        description="The book you tried to open is no longer in your library. It may have been removed or renamed. Re-scan your library to rebuild the catalog."
        primaryAction={
          <Button asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to library
            </Link>
          </Button>
        }
      />
    );
  }

  if (loadState.kind === "error") {
    return (
      <ReaderMessage
        title="Could not open this book"
        description={loadState.message}
        tone="danger"
        primaryAction={
          <Button onClick={() => void loadBook()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        }
        secondaryAction={
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Link>
          </Button>
        }
      />
    );
  }

  const { book } = loadState;
  const displayTitle = stripReadingOrderPrefix(book.title);
  if (!readerData) {
    return (
      <main className="grid min-h-screen place-items-center bg-paper text-ink">
        <div className="flex items-center gap-3 rounded-lg border border-rule bg-paper-raised px-5 py-4 text-sm text-ink-soft shadow-paper">
          <span className="inline-block h-2 w-2 animate-pulse-soft rounded-full bg-accent" />
          Preparing reader...
        </div>
      </main>
    );
  }

  return (
    <main
      className={cn(
        "flex min-h-screen flex-col transition-colors duration-200",
        pageThemeClass[readerTheme],
      )}
    >
      <header
        className={cn(
          "border-b backdrop-blur transition-colors duration-200",
          headerThemeClass[readerTheme],
        )}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-4 py-3 md:flex-nowrap md:px-6">
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link href="/" aria-label="Back to library">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Library</span>
            </Link>
          </Button>

          <div className="mx-3 hidden h-6 w-px bg-rule sm:block" aria-hidden="true" />

          <div className="min-w-0 flex-1 basis-[min(100%,16rem)]">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
              <BookOpen className="h-3 w-3" aria-hidden="true" />
              Reading
            </p>
            <h1 className="break-words font-display text-base font-medium leading-snug text-ink sm:text-lg">
              {displayTitle}
            </h1>
            <p className="break-words text-xs leading-snug text-ink-muted">
              {book.author}
              {book.seriesName ? (
                <>
                  {" · "}
                  <span>
                    {book.seriesName}
                    {book.seriesIndex ? ` #${book.seriesIndex}` : ""}
                  </span>
                </>
              ) : null}
            </p>
          </div>

          <div className="ml-auto flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center">
            <ReaderTtsControls
              bookLanguage={book.language}
              location={location}
              renditionRef={renditionRef}
              applyProgressFromTts={applyProgressFromTts}
              onHighlight={applyTtsHighlight}
              onHighlightClear={clearTtsHighlight}
              onRegisterStop={(fn) => {
                stopTtsRef.current = fn;
              }}
              onTtsActiveChange={(active) => {
                ttsActiveRef.current = active;
              }}
            />
            <div className="relative">
              <ReaderBookmarks
                bookmarks={bm.bookmarks}
                open={bookmarksOpen}
                onToggle={() => setBookmarksOpen((prev) => !prev)}
                onAdd={() => {
                  if (location) {
                    void bm.add(location, "");
                  }
                }}
                onRemove={(bmId) => void bm.remove(bmId)}
                onNavigate={(cfi) => {
                  setLocation(cfi);
                  setBookmarksOpen(false);
                }}
              />
            </div>
            <ReaderThemeSwitcher current={readerTheme} onChange={changeReaderTheme} />
            <SaveIndicator
              state={saveState}
              onRetry={() => location && void saveProgress(location)}
            />
          </div>
        </div>
      </header>

      <section className="relative flex-1">
        <div className="absolute inset-0">
          <ReactReader
            url={readerData}
            readerStyles={readerStyles}
            epubOptions={readerEpubOptions}
            showToc
            location={location}
            getRendition={(rendition) => {
              renditionRef.current = rendition;
              rendition.themes.default({
                ".tts-highlight": {
                  "background-color": "rgba(250, 204, 21, 0.35) !important",
                  "border-radius": "2px",
                  transition: "background-color 0.2s ease",
                },
              });
              applyEpubTheme(rendition, readerTheme);
              const cfi = pendingRestoreCfiRef.current;
              if (!cfi) return;
              void rendition.book.ready.then(async () => {
                try {
                  await rendition.display(cfi);
                } catch {
                  /* invalid or stale CFI */
                } finally {
                  pendingRestoreCfiRef.current = null;
                }
              });
            }}
            locationChanged={(epubcfi: string) => {
              if (ttsActiveRef.current && !applyingTtsLocationRef.current) {
                stopTtsRef.current?.();
              }
              applyingTtsLocationRef.current = false;
              setLocation(epubcfi);
              void saveProgress(epubcfi);
            }}
          />
        </div>
      </section>
    </main>
  );
}

function SaveIndicator({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state.kind === "idle") return null;

  if (state.kind === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md border border-danger-ink/20 bg-danger-soft px-2.5 py-1 text-[11px] font-medium text-danger-ink hover:bg-danger-soft/80"
        title={state.message}
      >
        Progress save failed · retry
      </button>
    );
  }

  return (
    <span
      className={cn(
        "hidden rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums sm:inline-flex",
        state.kind === "saving"
          ? "bg-paper-sunk text-ink-muted"
          : "bg-success-soft text-success-ink",
      )}
    >
      {state.kind === "saving" ? "Saving..." : "Saved"}
    </span>
  );
}

function ReaderMessage({
  title,
  description,
  primaryAction,
  secondaryAction,
  tone = "neutral",
}: {
  title: string;
  description: string;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  tone?: "neutral" | "danger";
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-6 py-16 text-ink">
      <div className="w-full max-w-md space-y-4 text-center">
        <StatusMessage
          tone={tone === "danger" ? "danger" : "neutral"}
          title={title}
          className="text-left"
        >
          {description}
        </StatusMessage>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {primaryAction}
          {secondaryAction}
        </div>
      </div>
    </main>
  );
}
