'use client';

import type { Rendition } from 'epubjs';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Maximize2, SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReaderSearchHit } from '@/lib/reader-search';
import { Button } from '@/components/ui/button';
import { ReaderBookmarks } from '@/components/reader-bookmarks';
import { ReaderSearchField } from '@/components/reader/reader-search-field';
import { ReaderThemeSwitcher } from '@/components/reader-theme-switcher';
import { PdfZoomControls } from '@/components/reader/pdf-zoom-controls';
import { ReaderTypography } from '@/components/reader-typography';
import { ReaderTtsControls } from '@/components/reader-tts-controls';
import { SaveIndicator, TtsStatusDisplay } from '@/components/reader/reader-states';
import type { Book } from '@/components/reader/reader-styles';
import { headerThemeClass } from '@/components/reader/reader-styles';
import { stripReadingOrderPrefix } from '@/lib/title';
import type { ReaderFontFamily, ReaderTheme } from '@/lib/types';
import type { Bookmark } from '@/lib/types';
import { copy } from '@/lib/copy';
import { forgetOpenBook } from '@/lib/resume-reading';
import { cn } from '@/lib/utils';

type ReaderHeaderProps = {
  book: Book;
  readerTheme: ReaderTheme;
  location: string | null;
  stopTtsRef: React.MutableRefObject<(() => void) | null>;
  ttsActiveRef: React.MutableRefObject<boolean>;
  onTtsStatusChange: (phase: import('@/components/reader-tts-controls').TtsPhase, line: string | null) => void;
  applyProgressFromTts: (cfi: string) => void;
  bookmarks: Bookmark[];
  bookmarksOpen: boolean;
  onToggleBookmarks: () => void;
  onAddBookmark: (label: string) => void;
  onRemoveBookmark: (id: string) => void;
  onNavigateBookmark: (cfi: string) => void;
  onThemeChange: (theme: ReaderTheme) => void;
  fontSize: number;
  fontFamily: ReaderFontFamily;
  bionic: boolean;
  onFontSizeChange: (size: number) => void;
  onFontFamilyChange: (family: ReaderFontFamily) => void;
  onBionicChange: (enabled: boolean) => void;
  ttsPhase: import('@/components/reader-tts-controls').TtsPhase;
  ttsStatusLine: string | null;
  saveState: import('@/components/reader/reader-styles').SaveState;
  onRetrySave: () => void;
  renditionRef: React.RefObject<Rendition | null>;
  immersive: boolean;
  onEnterFullscreen: () => void;
  searchBook: (query: string) => Promise<{ hits: ReaderSearchHit[]; truncated: boolean }>;
  onNavigateSearchHit: (cfi: string) => void;
  isPdf?: boolean;
};

export function ReaderHeader({
  book,
  readerTheme,
  location,
  stopTtsRef,
  ttsActiveRef,
  onTtsStatusChange,
  applyProgressFromTts,
  bookmarks,
  bookmarksOpen,
  onToggleBookmarks,
  onAddBookmark,
  onRemoveBookmark,
  onNavigateBookmark,
  onThemeChange,
  fontSize,
  fontFamily,
  bionic,
  onFontSizeChange,
  onFontFamilyChange,
  onBionicChange,
  ttsPhase,
  ttsStatusLine,
  saveState,
  onRetrySave,
  renditionRef,
  immersive,
  onEnterFullscreen,
  searchBook,
  onNavigateSearchHit,
  isPdf = false,
}: ReaderHeaderProps) {
  const displayTitle = stripReadingOrderPrefix(book.title);
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toolsOpen) return;

    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (target instanceof Element && target.closest('[data-radix-popper-content-wrapper]')) {
        return;
      }
      const root = toolbarRef.current;
      if (!root) return;
      const panel = root.querySelector('[data-reader-tools-panel]');
      const toggle = root.querySelector('[data-reader-tools-toggle]');
      if (panel?.contains(target) || toggle?.contains(target)) return;
      setToolsOpen(false);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setToolsOpen(false);
    };

    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [toolsOpen]);

  const toggleTools = () => {
    const next = !toolsOpen;
    if (next && bookmarksOpen) onToggleBookmarks();
    setToolsOpen(next);
  };

  const toggleBookmarks = () => {
    if (!bookmarksOpen) setToolsOpen(false);
    onToggleBookmarks();
  };

  return (
    <header
      className={cn(
        'relative z-10 border-b backdrop-blur-xl transition-colors duration-200',
        headerThemeClass[readerTheme],
        immersive && 'hidden',
      )}
    >
      <div className='mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-3 md:px-8'>
        <div className='flex min-w-0 items-center gap-3'>
          <Button asChild variant='ghost' size='sm' className='-ml-2 shrink-0'>
            <Link href='/' aria-label={copy.reader.backToLibrary} onClick={() => forgetOpenBook()}>
              <ArrowLeft className='h-4 w-4' aria-hidden='true' />
              <span className='hidden sm:inline'>{copy.reader.library}</span>
            </Link>
          </Button>

          <div className='min-w-0 flex-1'>
            <p className='flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] opacity-60'>
              <BookOpen className='h-3 w-3 shrink-0' aria-hidden='true' />
              {copy.reader.reading}
            </p>
            <h1 className='truncate font-display text-base font-medium leading-tight sm:text-lg' title={displayTitle}>
              {displayTitle}
            </h1>
            <p
              className='truncate text-xs leading-snug opacity-60'
              title={[
                book.author,
                book.seriesName && `${book.seriesName}${book.seriesIndex ? ` #${book.seriesIndex}` : ''}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            >
              {book.author}
              {book.seriesName ? (
                <>
                  {' · '}
                  <span>
                    {book.seriesName}
                    {book.seriesIndex ? ` #${book.seriesIndex}` : ''}
                  </span>
                </>
              ) : null}
            </p>
          </div>

          <div className='flex shrink-0 items-center gap-2'>
            <TtsStatusDisplay phase={ttsPhase} statusLine={ttsStatusLine} />
            <SaveIndicator state={saveState} onRetry={onRetrySave} />
          </div>
        </div>

        <ReaderSearchField searchBook={searchBook} onNavigateSearchHit={onNavigateSearchHit} />

        {isPdf ? (
          <div ref={toolbarRef} className='relative flex flex-nowrap items-center gap-2 md:flex-wrap md:gap-3'>
            <div className='ml-auto flex shrink-0 items-center gap-2 md:ml-0'>
              <div className='relative'>
                <ReaderBookmarks
                  bookmarks={bookmarks}
                  open={bookmarksOpen}
                  onToggle={toggleBookmarks}
                  onAdd={onAddBookmark}
                  onRemove={onRemoveBookmark}
                  onNavigate={onNavigateBookmark}
                />
              </div>
              <div className='hidden items-center gap-2 md:flex'>
                <ReaderThemeSwitcher current={readerTheme} onChange={onThemeChange} />
                <PdfZoomControls zoom={fontSize} onZoomChange={onFontSizeChange} />
              </div>
              <Button
                type='button'
                size='sm'
                variant='outline'
                className='h-8 w-8 shrink-0 rounded-full p-0'
                aria-label={copy.reader.fullscreen}
                onClick={onEnterFullscreen}
              >
                <Maximize2 className='h-3.5 w-3.5' aria-hidden='true' />
              </Button>
              <Button
                type='button'
                size='sm'
                variant={toolsOpen ? 'secondary' : 'outline'}
                className='h-8 w-8 rounded-full p-0 md:hidden'
                data-reader-tools-toggle=''
                aria-expanded={toolsOpen}
                aria-controls='reader-tools-panel'
                aria-label={copy.reader.toolsAria}
                onClick={toggleTools}
              >
                <SlidersHorizontal className='h-3.5 w-3.5' aria-hidden='true' />
              </Button>
            </div>

            {toolsOpen ? (
              <div
                id='reader-tools-panel'
                data-reader-tools-panel=''
                className='absolute inset-x-0 top-full z-30 mt-2 rounded-xl border border-rule bg-paper-raised p-4 shadow-raised md:hidden'
              >
                <div className='flex flex-col gap-4'>
                  <div className='flex flex-col gap-2'>
                    <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle'>
                      {copy.reader.themeLabel}
                    </p>
                    <ReaderThemeSwitcher current={readerTheme} onChange={onThemeChange} />
                  </div>
                  <div className='flex flex-col gap-2 border-t border-rule pt-3'>
                    <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle'>
                      {copy.reader.textLabel}
                    </p>
                    <PdfZoomControls zoom={fontSize} onZoomChange={onFontSizeChange} />
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <ReaderTtsControls
            key={book.language ?? 'default'}
            bookLanguage={book.language}
            location={location}
            renditionRef={renditionRef}
            applyProgressFromTts={applyProgressFromTts}
            stopRef={stopTtsRef}
            onTtsActiveChange={(active) => {
              ttsActiveRef.current = active;
            }}
            onStatusChange={onTtsStatusChange}
          >
            {({ transport, renderSettings }) => (
              <div ref={toolbarRef} className='relative flex flex-nowrap items-center gap-2 md:flex-wrap md:gap-3'>
                {transport}
                <div className='hidden items-center gap-1.5 md:flex'>{renderSettings('inline')}</div>

                <div className='ml-auto flex shrink-0 items-center gap-2 md:ml-0'>
                  <div className='relative'>
                    <ReaderBookmarks
                      bookmarks={bookmarks}
                      open={bookmarksOpen}
                      onToggle={toggleBookmarks}
                      onAdd={onAddBookmark}
                      onRemove={onRemoveBookmark}
                      onNavigate={onNavigateBookmark}
                    />
                  </div>
                  <div className='hidden items-center gap-2 md:flex'>
                    <ReaderThemeSwitcher current={readerTheme} onChange={onThemeChange} />
                    <ReaderTypography
                      fontSize={fontSize}
                      fontFamily={fontFamily}
                      bionic={bionic}
                      onFontSizeChange={onFontSizeChange}
                      onFontFamilyChange={onFontFamilyChange}
                      onBionicChange={onBionicChange}
                    />
                  </div>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    className='h-8 w-8 shrink-0 rounded-full p-0'
                    aria-label={copy.reader.fullscreen}
                    onClick={onEnterFullscreen}
                  >
                    <Maximize2 className='h-3.5 w-3.5' aria-hidden='true' />
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant={toolsOpen ? 'secondary' : 'outline'}
                    className='h-8 w-8 rounded-full p-0 md:hidden'
                    data-reader-tools-toggle=''
                    aria-expanded={toolsOpen}
                    aria-controls='reader-tools-panel'
                    aria-label={copy.reader.toolsAria}
                    onClick={toggleTools}
                  >
                    <SlidersHorizontal className='h-3.5 w-3.5' aria-hidden='true' />
                  </Button>
                </div>

                {toolsOpen ? (
                  <div
                    id='reader-tools-panel'
                    data-reader-tools-panel=''
                    className='absolute inset-x-0 top-full z-30 mt-2 rounded-xl border border-rule bg-paper-raised p-4 shadow-raised md:hidden'
                  >
                    <div className='flex flex-col gap-4'>
                      {renderSettings('stack')}
                      <div className='flex flex-col gap-2 border-t border-rule pt-3'>
                        <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle'>
                          {copy.reader.themeLabel}
                        </p>
                        <ReaderThemeSwitcher current={readerTheme} onChange={onThemeChange} />
                      </div>
                      <div className='flex flex-col gap-2 border-t border-rule pt-3'>
                        <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle'>
                          {copy.reader.textLabel}
                        </p>
                        <ReaderTypography
                          fontSize={fontSize}
                          fontFamily={fontFamily}
                          bionic={bionic}
                          onFontSizeChange={onFontSizeChange}
                          onFontFamilyChange={onFontFamilyChange}
                          onBionicChange={onBionicChange}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </ReaderTtsControls>
        )}
      </div>
    </header>
  );
}
