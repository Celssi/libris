"use client";

import type { Rendition } from "epubjs";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReaderBookmarks } from "@/components/reader-bookmarks";
import { ReaderThemeSwitcher } from "@/components/reader-theme-switcher";
import { ReaderTypography } from "@/components/reader-typography";
import { ReaderTtsControls } from "@/components/reader-tts-controls";
import { SaveIndicator, TtsStatusDisplay } from "@/components/reader/reader-states";
import type { Book } from "@/components/reader/reader-styles";
import { headerThemeClass } from "@/components/reader/reader-styles";
import { stripReadingOrderPrefix } from "@/lib/title";
import type { ReaderFontFamily, ReaderTheme } from "@/lib/types";
import type { Bookmark } from "@/lib/types";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";

type ReaderHeaderProps = {
  book: Book;
  readerTheme: ReaderTheme;
  location: string | null;
  stopTtsRef: React.MutableRefObject<(() => void) | null>;
  ttsActiveRef: React.MutableRefObject<boolean>;
  onTtsStatusChange: (
    phase: import("@/components/reader-tts-controls").TtsPhase,
    line: string | null,
  ) => void;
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
  onFontSizeChange: (size: number) => void;
  onFontFamilyChange: (family: ReaderFontFamily) => void;
  ttsPhase: import("@/components/reader-tts-controls").TtsPhase;
  ttsStatusLine: string | null;
  saveState: import("@/components/reader/reader-styles").SaveState;
  onRetrySave: () => void;
  renditionRef: React.RefObject<Rendition | null>;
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
  onFontSizeChange,
  onFontFamilyChange,
  ttsPhase,
  ttsStatusLine,
  saveState,
  onRetrySave,
  renditionRef,
}: ReaderHeaderProps) {
  const displayTitle = stripReadingOrderPrefix(book.title);

  return (
    <header
      className={cn(
        "relative z-10 border-b backdrop-blur-xl transition-colors duration-200",
        headerThemeClass[readerTheme],
      )}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-3 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Button asChild variant="ghost" size="sm" className="-ml-2 shrink-0">
            <Link href="/" aria-label={copy.reader.backToLibrary}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{copy.reader.library}</span>
            </Link>
          </Button>

          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] opacity-60">
              <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
              {copy.reader.reading}
            </p>
            <h1
              className="truncate font-display text-base font-medium leading-tight sm:text-lg"
              title={displayTitle}
            >
              {displayTitle}
            </h1>
            <p
              className="truncate text-xs leading-snug opacity-60"
              title={[
                book.author,
                book.seriesName &&
                  `${book.seriesName}${book.seriesIndex ? ` #${book.seriesIndex}` : ""}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            >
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

          <div className="flex shrink-0 items-center gap-2">
            <TtsStatusDisplay phase={ttsPhase} statusLine={ttsStatusLine} />
            <SaveIndicator state={saveState} onRetry={onRetrySave} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <ReaderTtsControls
            key={book.language ?? "default"}
            bookLanguage={book.language}
            location={location}
            renditionRef={renditionRef}
            applyProgressFromTts={applyProgressFromTts}
            stopRef={stopTtsRef}
            onTtsActiveChange={(active) => {
              ttsActiveRef.current = active;
            }}
            onStatusChange={onTtsStatusChange}
          />
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <ReaderBookmarks
                bookmarks={bookmarks}
                open={bookmarksOpen}
                onToggle={onToggleBookmarks}
                onAdd={onAddBookmark}
                onRemove={onRemoveBookmark}
                onNavigate={onNavigateBookmark}
              />
            </div>
            <ReaderThemeSwitcher current={readerTheme} onChange={onThemeChange} />
            <ReaderTypography
              fontSize={fontSize}
              fontFamily={fontFamily}
              onFontSizeChange={onFontSizeChange}
              onFontFamilyChange={onFontFamilyChange}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
