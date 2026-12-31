'use client';

import type { Rendition } from 'epubjs';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { PdfReaderViewport } from '@/components/reader/pdf-reader-viewport';
import { ReaderHeader } from '@/components/reader/reader-header';
import { ReaderViewport } from '@/components/reader/reader-viewport';
import { initialReaderUiState, readerUiReducer } from '@/components/reader/reader-reducer';
import { ReaderLoadingShell, ReaderMessage } from '@/components/reader/reader-states';
import { applyEpubTheme, pageThemeClass } from '@/components/reader/reader-styles';
import type { Book, LoadState, SaveState } from '@/components/reader/reader-styles';
import { useBookmarks } from '@/hooks/use-bookmarks';
import type { ReaderFontFamily, ReaderTheme } from '@/lib/types';
import { apiFetch } from '@/lib/api';
import { copy } from '@/lib/copy';
import { inferBookFormat, looksLikePdf, parsePdfPage } from '@/lib/book-format';
import { searchEpub } from '@/lib/epub-search';
import { searchPdf } from '@/lib/pdf-search';
import { normalizeReaderSearchQuery, type ReaderSearchHit } from '@/lib/reader-search';
import { readOfflineBook, saveOfflineBook, updateOfflineCfi } from '@/lib/offline-book-cache';
import { forgetOpenBook, rememberOpenBook } from '@/lib/resume-reading';
import { cn } from '@/lib/utils';

function useBookReader(id: string) {
  const [loadState, setLoadState] = useState<LoadState>({ kind: 'loading' });
  const [location, setLocation] = useState<string | null>(null);
  const [readerData, setReaderData] = useState<ArrayBuffer | null>(null);
  const [offlineCached, setOfflineCached] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ kind: 'idle' });
  const [ui, dispatch] = useReducer(readerUiReducer, initialReaderUiState);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const ttsActiveRef = useRef(false);
  const stopTtsRef = useRef<(() => void) | null>(null);
  const locationsReadyRef = useRef(false);
  const pendingRestoreCfiRef = useRef<string | null>(null);

  const bm = useBookmarks(id);

  const loadBook = useCallback(async () => {
    setLoadState({ kind: 'loading' });
    setReaderData(null);
    setOfflineCached(false);
    try {
      const [bookResponse, progressResponse, contentResponse, settingsResponse] = await Promise.all([
        apiFetch(`/api/library/book/${id}`),
        apiFetch(`/api/library/book/${id}/progress`),
        apiFetch(`/api/library/book/${id}/content`),
        apiFetch('/api/library/settings'),
      ]);

      if (bookResponse.status === 404) {
        setLoadState({ kind: 'not-found' });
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
          readerBionic?: boolean;
        };
        const validThemes = new Set<ReaderTheme>(['light', 'dark', 'sepia']);
        const validFonts = new Set<ReaderFontFamily>(['serif', 'sans-serif', 'monospace']);
        dispatch({
          type: 'applySettings',
          settings: {
            ...(settings.readerTheme && validThemes.has(settings.readerTheme as ReaderTheme)
              ? { readerTheme: settings.readerTheme as ReaderTheme }
              : {}),
            ...(typeof settings.readerFontSize === 'number' ? { readerFontSize: settings.readerFontSize } : {}),
            ...(settings.readerFontFamily && validFonts.has(settings.readerFontFamily as ReaderFontFamily)
              ? { readerFontFamily: settings.readerFontFamily as ReaderFontFamily }
              : {}),
            ...(typeof settings.readerBionic === 'boolean' ? { readerBionic: settings.readerBionic } : {}),
          },
        });
      }

      const savedCfi = progressData.progress?.cfi ?? null;
      pendingRestoreCfiRef.current = savedCfi;
      setLocation(savedCfi);
      setLoadState({ kind: 'ready', book: bookData.book });
      void saveOfflineBook({
        id,
        book: bookData.book,
        content,
        cfi: savedCfi,
      });
    } catch (error) {
      const cached = await readOfflineBook(id);
      if (cached) {
        pendingRestoreCfiRef.current = cached.cfi;
        setLocation(cached.cfi);
        setReaderData(cached.content);
        setOfflineCached(true);
        setLoadState({ kind: 'ready', book: cached.book });
        return;
      }
      const message = error instanceof Error ? error.message : 'Unknown error';
      setLoadState({ kind: 'error', message });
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
      setSaveState({ kind: 'saving' });
      try {
        const response = await apiFetch(`/api/library/book/${id}/progress`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cfi,
            ...(percentage != null ? { percentage } : {}),
          }),
        });
        if (!response.ok) {
          throw new Error(`Save failed (${response.status})`);
        }
        setSaveState({ kind: 'saved' });
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
          setSaveState({ kind: 'idle' });
        }, 1500);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        setSaveState({ kind: 'error', message });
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
      dispatch({ type: 'setTheme', theme });
      const rendition = renditionRef.current;
      if (rendition) applyEpubTheme(rendition, theme, ui.fontSize, ui.fontFamily);
      void apiFetch('/api/library/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readerTheme: theme }),
      });
    },
    [ui.fontSize, ui.fontFamily],
  );

  const changeFontSize = useCallback(
    (size: number) => {
      dispatch({ type: 'setFontSize', size });
      const rendition = renditionRef.current;
      if (rendition) applyEpubTheme(rendition, ui.readerTheme, size, ui.fontFamily);
      void apiFetch('/api/library/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readerFontSize: size }),
      });
    },
    [ui.readerTheme, ui.fontFamily],
  );

  const changeBionic = useCallback((enabled: boolean) => {
    dispatch({ type: 'setBionic', enabled });
    void apiFetch('/api/library/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ readerBionic: enabled }),
    });
  }, []);

  const changeFontFamily = useCallback(
    (family: ReaderFontFamily) => {
      dispatch({ type: 'setFontFamily', family });
      const rendition = renditionRef.current;
      if (rendition) applyEpubTheme(rendition, ui.readerTheme, ui.fontSize, family);
      void apiFetch('/api/library/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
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
      dispatch({ type: 'setReadProgress', progress: percentage });
      void updateOfflineCfi(id, cfi);
      void saveProgress(cfi, percentage);
    },
    [id, saveProgress],
  );

  const searchBook = useCallback(async (query: string): Promise<{ hits: ReaderSearchHit[]; truncated: boolean }> => {
    const normalizedQuery = normalizeReaderSearchQuery(query);
    if (!normalizedQuery) return { hits: [], truncated: false };
    const pdfDoc = pdfDocRef.current;
    if (pdfDoc) {
      try {
        return await searchPdf(pdfDoc, query);
      } catch {
        return { hits: [], truncated: false };
      }
    }
    const rendition = renditionRef.current;
    if (!rendition) return { hits: [], truncated: false };
    try {
      const result = await searchEpub(rendition, query);
      return { hits: result.hits, truncated: result.truncated };
    } catch {
      return { hits: [], truncated: false };
    }
  }, []);

  const navigateToSearchHit = useCallback(
    (cfi: string) => {
      const pdfPage = parsePdfPage(cfi);
      if (pdfPage) {
        onLocationChanged(cfi, null);
        return;
      }
      const rendition = renditionRef.current;
      if (!rendition) return;
      void rendition.display(cfi).catch(() => {
        /* invalid or stale CFI */
      });
    },
    [onLocationChanged],
  );

  return {
    loadState,
    loadBook,
    readerData,
    offlineCached,
    location,
    saveState,
    ui,
    dispatch,
    bm,
    renditionRef,
    pdfDocRef,
    ttsActiveRef,
    stopTtsRef,
    locationsReadyRef,
    pendingRestoreCfiRef,
    applyProgressFromTts,
    changeReaderTheme,
    changeFontSize,
    changeFontFamily,
    changeBionic,
    onLocationChanged,
    saveProgress,
    searchBook,
    navigateToSearchHit,
  };
}

export function BookReaderShell({ id }: { id: string }) {
  const reader = useBookReader(id);
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reader.loadState.kind === 'not-found') {
      forgetOpenBook();
      return;
    }
    if (reader.loadState.kind !== 'ready') {
      return;
    }
    rememberOpenBook(id);
    let unloading = false;
    const onPageHide = () => {
      unloading = true;
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      if (!unloading) forgetOpenBook();
    };
  }, [id, reader.loadState.kind]);
  const [immersive, setImmersive] = useState(false);
  const nativeFullscreen = useRef(false);

  const exitFullscreen = useCallback(() => {
    setImmersive(false);
    nativeFullscreen.current = false;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {
        /* already left fullscreen */
      });
    }
  }, []);

  const enterFullscreen = useCallback(() => {
    setImmersive(true);
    const root = rootRef.current;
    if (!root?.requestFullscreen) return;
    void root
      .requestFullscreen()
      .then(() => {
        nativeFullscreen.current = true;
      })
      .catch(() => {
        nativeFullscreen.current = false;
      });
  }, []);

  useEffect(() => {
    const onChange = () => {
      if (nativeFullscreen.current && !document.fullscreenElement) {
        nativeFullscreen.current = false;
        setImmersive(false);
      }
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  if (reader.loadState.kind === 'loading') {
    return <ReaderLoadingShell message={copy.reader.loading} />;
  }

  if (reader.loadState.kind === 'not-found') {
    return (
      <ReaderMessage
        title={copy.reader.notFoundTitle}
        description={copy.reader.notFoundLead}
        primaryAction={
          <Button asChild>
            <Link href='/' onClick={() => forgetOpenBook()}>
              <ArrowLeft className='h-4 w-4' aria-hidden='true' />
              {copy.reader.backToLibrary}
            </Link>
          </Button>
        }
      />
    );
  }

  if (reader.loadState.kind === 'error') {
    return (
      <ReaderMessage
        title={copy.reader.openFailed}
        description={reader.loadState.message}
        tone='danger'
        primaryAction={<Button onClick={() => void reader.loadBook()}>{copy.reader.tryAgain}</Button>}
        secondaryAction={
          <Button asChild variant='outline'>
            <Link href='/' onClick={() => forgetOpenBook()}>
              {copy.reader.back}
            </Link>
          </Button>
        }
      />
    );
  }

  if (!reader.readerData) {
    return <ReaderLoadingShell message={copy.reader.preparing} />;
  }

  const { book } = reader.loadState;
  const isPdf =
    inferBookFormat({ format: book.format }) === 'pdf' ||
    (reader.readerData ? looksLikePdf(new Uint8Array(reader.readerData.slice(0, 5))) : false);

  return (
    <main
      ref={rootRef}
      className={cn(
        'flex min-h-dvh flex-col transition-colors duration-200',
        pageThemeClass[reader.ui.readerTheme],
        immersive && 'fixed inset-0 z-40 h-dvh min-h-0',
      )}
      style={
        immersive
          ? {
              paddingTop: 'env(safe-area-inset-top)',
              paddingRight: 'env(safe-area-inset-right)',
              paddingBottom: 'env(safe-area-inset-bottom)',
              paddingLeft: 'env(safe-area-inset-left)',
            }
          : undefined
      }
    >
      {reader.offlineCached ? (
        <p className='bg-paper-sunk px-4 py-2 text-center text-xs text-ink-muted'>{copy.reader.offlineCached}</p>
      ) : null}
      <ReaderHeader
        book={book}
        readerTheme={reader.ui.readerTheme}
        location={reader.location}
        stopTtsRef={reader.stopTtsRef}
        ttsActiveRef={reader.ttsActiveRef}
        onTtsStatusChange={(phase, line) => reader.dispatch({ type: 'setTtsStatus', phase, line })}
        applyProgressFromTts={reader.applyProgressFromTts}
        bookmarks={reader.bm.bookmarks}
        bookmarksOpen={reader.ui.bookmarksOpen}
        onToggleBookmarks={() => reader.dispatch({ type: 'toggleBookmarks' })}
        onAddBookmark={(label) => {
          if (reader.location) void reader.bm.add(reader.location, label);
        }}
        onRemoveBookmark={(bmId) => void reader.bm.remove(bmId)}
        isPdf={isPdf}
        onNavigateBookmark={(cfi) => {
          reader.dispatch({ type: 'setBookmarksOpen', open: false });
          reader.onLocationChanged(cfi, null);
        }}
        onThemeChange={reader.changeReaderTheme}
        fontSize={reader.ui.fontSize}
        fontFamily={reader.ui.fontFamily}
        bionic={reader.ui.bionic}
        onFontSizeChange={reader.changeFontSize}
        onFontFamilyChange={reader.changeFontFamily}
        onBionicChange={reader.changeBionic}
        ttsPhase={reader.ui.ttsPhase}
        ttsStatusLine={reader.ui.ttsStatusLine}
        saveState={reader.saveState}
        onRetrySave={() => reader.location && void reader.saveProgress(reader.location)}
        renditionRef={reader.renditionRef}
        immersive={immersive}
        onEnterFullscreen={enterFullscreen}
        searchBook={reader.searchBook}
        onNavigateSearchHit={(cfi) => {
          reader.dispatch({ type: 'setBookmarksOpen', open: false });
          reader.navigateToSearchHit(cfi);
        }}
      />
      {isPdf ? (
        <PdfReaderViewport
          readerData={reader.readerData}
          readerTheme={reader.ui.readerTheme}
          zoom={reader.ui.fontSize}
          location={reader.location}
          readProgress={reader.ui.readProgress}
          pdfDocRef={reader.pdfDocRef}
          pendingRestoreCfiRef={reader.pendingRestoreCfiRef}
          onLocationChanged={reader.onLocationChanged}
          immersive={immersive}
          onExitFullscreen={exitFullscreen}
        />
      ) : (
        <ReaderViewport
          readerData={reader.readerData}
          readerTheme={reader.ui.readerTheme}
          fontSize={reader.ui.fontSize}
          fontFamily={reader.ui.fontFamily}
          bionic={reader.ui.bionic}
          location={reader.location}
          readProgress={reader.ui.readProgress}
          renditionRef={reader.renditionRef}
          pendingRestoreCfiRef={reader.pendingRestoreCfiRef}
          locationsReadyRef={reader.locationsReadyRef}
          ttsActiveRef={reader.ttsActiveRef}
          stopTtsRef={reader.stopTtsRef}
          onLocationChanged={reader.onLocationChanged}
          immersive={immersive}
          onExitFullscreen={exitFullscreen}
        />
      )}
    </main>
  );
}
