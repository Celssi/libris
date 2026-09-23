"use client";

import type { Rendition } from "epubjs";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ReaderHeader } from "@/components/reader/reader-header";
import { ReaderViewport } from "@/components/reader/reader-viewport";
import { initialReaderUiState, readerUiReducer } from "@/components/reader/reader-reducer";
import { ReaderLoadingShell, ReaderMessage } from "@/components/reader/reader-states";
import { applyEpubTheme, pageThemeClass } from "@/components/reader/reader-styles";
import type { Book, LoadState, SaveState } from "@/components/reader/reader-styles";
import { useBookmarks } from "@/hooks/use-bookmarks";
import type { ReaderFontFamily, ReaderTheme } from "@/lib/types";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

function useBookReader(id: string) {
  const [loadState, setLoadState] = useState<LoadState>({ kind: "loading" });
  const [location, setLocation] = useState<string | null>(null);
  const [readerData, setReaderData] = useState<ArrayBuffer | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const [ui, dispatch] = useReducer(readerUiReducer, initialReaderUiState);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const ttsActiveRef = useRef(false);
  const stopTtsRef = useRef<(() => void) | null>(null);
  const locationsReadyRef = useRef(false);
  const pendingRestoreCfiRef = useRef<string | null>(null);

  const bm = useBookmarks(id);

  const loadBook = useCallback(async () => {
    setLoadState({ kind: "loading" });
    setReaderData(null);
    try {
      const [bookResponse, progressResponse, contentResponse, settingsResponse] = await Promise.all(
        [
          apiFetch(`/api/library/book/${id}`),
          apiFetch(`/api/library/book/${id}/progress`),
          apiFetch(`/api/library/book/${id}/content`),
          apiFetch("/api/library/settings"),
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
        const settings = (await settingsResponse.json()) as {
          readerTheme?: string;
          readerFontSize?: number;
          readerFontFamily?: string;
        };
        const validThemes = new Set<ReaderTheme>(["light", "dark", "sepia"]);
        const validFonts = new Set<ReaderFontFamily>(["serif", "sans-serif", "monospace"]);
        dispatch({
          type: "applySettings",
          settings: {
            ...(settings.readerTheme && validThemes.has(settings.readerTheme as ReaderTheme)
              ? { readerTheme: settings.readerTheme as ReaderTheme }
              : {}),
            ...(typeof settings.readerFontSize === "number"
              ? { readerFontSize: settings.readerFontSize }
              : {}),
            ...(settings.readerFontFamily &&
            validFonts.has(settings.readerFontFamily as ReaderFontFamily)
              ? { readerFontFamily: settings.readerFontFamily as ReaderFontFamily }
              : {}),
          },
        });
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
    const timerRef = saveTimerRef;
    return () => {
      const timer = timerRef.current;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const saveProgress = useCallback(
    async (cfi: string, percentage?: number | null) => {
      setSaveState({ kind: "saving" });
      try {
        const response = await apiFetch(`/api/library/book/${id}/progress`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cfi,
            ...(percentage != null ? { percentage } : {}),
          }),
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
      void saveProgress(cfi);
    },
    [saveProgress],
  );

  const changeReaderTheme = useCallback(
    (theme: ReaderTheme) => {
      dispatch({ type: "setTheme", theme });
      const rendition = renditionRef.current;
      if (rendition) applyEpubTheme(rendition, theme, ui.fontSize, ui.fontFamily);
      void apiFetch("/api/library/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ readerTheme: theme }),
      });
    },
    [ui.fontSize, ui.fontFamily],
  );

  const changeFontSize = useCallback(
    (size: number) => {
      dispatch({ type: "setFontSize", size });
      const rendition = renditionRef.current;
      if (rendition) applyEpubTheme(rendition, ui.readerTheme, size, ui.fontFamily);
      void apiFetch("/api/library/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ readerFontSize: size }),
      });
    },
    [ui.readerTheme, ui.fontFamily],
  );

  const changeFontFamily = useCallback(
    (family: ReaderFontFamily) => {
      dispatch({ type: "setFontFamily", family });
      const rendition = renditionRef.current;
      if (rendition) applyEpubTheme(rendition, ui.readerTheme, ui.fontSize, family);
      void apiFetch("/api/library/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ readerFontFamily: family }),
      });
    },
    [ui.readerTheme, ui.fontSize],
  );

  useEffect(() => {
    const rendition = renditionRef.current;
    if (rendition) applyEpubTheme(rendition, ui.readerTheme, ui.fontSize, ui.fontFamily);
  }, [ui.readerTheme, ui.fontSize, ui.fontFamily]);

  const onLocationChanged = useCallback(
    (cfi: string, percentage: number | null) => {
      setLocation(cfi);
      dispatch({ type: "setReadProgress", progress: percentage });
      void saveProgress(cfi, percentage);
    },
    [saveProgress],
  );

  return {
    loadState,
    loadBook,
    readerData,
    location,
    saveState,
    ui,
    dispatch,
    bm,
    renditionRef,
    ttsActiveRef,
    stopTtsRef,
    locationsReadyRef,
    pendingRestoreCfiRef,
    applyProgressFromTts,
    changeReaderTheme,
    changeFontSize,
    changeFontFamily,
    onLocationChanged,
    saveProgress,
  };
}

export function BookReaderShell({ id }: { id: string }) {
  const reader = useBookReader(id);

  if (reader.loadState.kind === "loading") {
    return <ReaderLoadingShell message="Loading reader..." />;
  }

  if (reader.loadState.kind === "not-found") {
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

  if (reader.loadState.kind === "error") {
    return (
      <ReaderMessage
        title="Could not open this book"
        description={reader.loadState.message}
        tone="danger"
        primaryAction={<Button onClick={() => void reader.loadBook()}>Try again</Button>}
        secondaryAction={
          <Button asChild variant="outline">
            <Link href="/">Back</Link>
          </Button>
        }
      />
    );
  }

  if (!reader.readerData) {
    return <ReaderLoadingShell message="Preparing reader..." />;
  }

  const { book } = reader.loadState;

  return (
    <main
      className={cn(
        "flex min-h-screen flex-col transition-colors duration-200",
        pageThemeClass[reader.ui.readerTheme],
      )}
    >
      <ReaderHeader
        book={book}
        readerTheme={reader.ui.readerTheme}
        location={reader.location}
        stopTtsRef={reader.stopTtsRef}
        ttsActiveRef={reader.ttsActiveRef}
        onTtsStatusChange={(phase, line) => reader.dispatch({ type: "setTtsStatus", phase, line })}
        applyProgressFromTts={reader.applyProgressFromTts}
        bookmarks={reader.bm.bookmarks}
        bookmarksOpen={reader.ui.bookmarksOpen}
        onToggleBookmarks={() => reader.dispatch({ type: "toggleBookmarks" })}
        onAddBookmark={(label) => {
          if (reader.location) void reader.bm.add(reader.location, label);
        }}
        onRemoveBookmark={(bmId) => void reader.bm.remove(bmId)}
        onNavigateBookmark={(cfi) => {
          reader.dispatch({ type: "setBookmarksOpen", open: false });
          reader.onLocationChanged(cfi, null);
        }}
        onThemeChange={reader.changeReaderTheme}
        fontSize={reader.ui.fontSize}
        fontFamily={reader.ui.fontFamily}
        onFontSizeChange={reader.changeFontSize}
        onFontFamilyChange={reader.changeFontFamily}
        ttsPhase={reader.ui.ttsPhase}
        ttsStatusLine={reader.ui.ttsStatusLine}
        saveState={reader.saveState}
        onRetrySave={() => reader.location && void reader.saveProgress(reader.location)}
        renditionRef={reader.renditionRef}
      />
      <ReaderViewport
        readerData={reader.readerData}
        readerTheme={reader.ui.readerTheme}
        fontSize={reader.ui.fontSize}
        fontFamily={reader.ui.fontFamily}
        location={reader.location}
        readProgress={reader.ui.readProgress}
        renditionRef={reader.renditionRef}
        pendingRestoreCfiRef={reader.pendingRestoreCfiRef}
        locationsReadyRef={reader.locationsReadyRef}
        ttsActiveRef={reader.ttsActiveRef}
        stopTtsRef={reader.stopTtsRef}
        onLocationChanged={reader.onLocationChanged}
      />
    </main>
  );
}
