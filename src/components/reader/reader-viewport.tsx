"use client";

import type { Location, NavItem, Rendition } from "epubjs";
import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { ReaderToc } from "@/components/reader/reader-toc";
import {
  applyEpubTheme,
  baseReaderStyles,
  getDesktopSnapshot,
  headerThemeClass,
  readerAreaBg,
  readerEpubOptions,
  subscribeDesktop,
  tocTheme,
} from "@/components/reader/reader-styles";
import { copy } from "@/lib/copy";
import type { ReaderFontFamily, ReaderTheme } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useSyncExternalStore } from "react";

const ReactReader = dynamic(() => import("react-reader").then((module) => module.ReactReader), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm text-ink-muted">
      {copy.reader.preparing}
    </div>
  ),
});

type ReaderViewportProps = {
  readerData: ArrayBuffer;
  readerTheme: ReaderTheme;
  fontSize: number;
  fontFamily: ReaderFontFamily;
  location: string | null;
  readProgress: number | null;
  renditionRef: React.MutableRefObject<Rendition | null>;
  pendingRestoreCfiRef: React.MutableRefObject<string | null>;
  locationsReadyRef: React.MutableRefObject<boolean>;
  ttsActiveRef: React.MutableRefObject<boolean>;
  stopTtsRef: React.MutableRefObject<(() => void) | null>;
  onLocationChanged: (cfi: string, percentage: number | null) => void;
};

export function ReaderViewport({
  readerData,
  readerTheme,
  fontSize,
  fontFamily,
  location,
  readProgress,
  renditionRef,
  pendingRestoreCfiRef,
  locationsReadyRef,
  ttsActiveRef,
  stopTtsRef,
  onLocationChanged,
}: ReaderViewportProps) {
  const isDesktop = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, () => false);
  const toc = tocTheme[readerTheme];
  const [rendition, setRendition] = useState<Rendition | null>(null);
  const [tocItems, setTocItems] = useState<NavItem[]>([]);
  const [currentSpineIndex, setCurrentSpineIndex] = useState<number | null>(null);

  const navigateToHref = useCallback(
    (href: string) => {
      void renditionRef.current?.display(href);
    },
    [renditionRef],
  );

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
        left: isDesktop ? 24 : 8,
        right: isDesktop ? 24 : 8,
        top: isDesktop ? 50 : 12,
        bottom: isDesktop ? 20 : 8,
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

  return (
    <>
      <div className="relative flex min-h-0 flex-1">
        {isDesktop && tocItems.length > 0 ? (
          <ReaderToc
            toc={tocItems}
            currentSpineIndex={currentSpineIndex}
            rendition={rendition}
            readerTheme={readerTheme}
            onNavigate={navigateToHref}
          />
        ) : null}
        <section className="relative flex-1">
          <div className="absolute inset-0">
            <ReactReader
              url={readerData}
              readerStyles={readerStyles}
              epubOptions={readerEpubOptions}
              showToc={!isDesktop}
              location={location}
              getRendition={(rendition) => {
                renditionRef.current = rendition;
                setRendition(rendition);
                rendition.on("relocated", (loc: Location) => {
                  setCurrentSpineIndex(loc.start.index);
                });
                void rendition.book.loaded.navigation.then((navigation) => {
                  setTocItems(navigation.toc);
                });
                applyEpubTheme(rendition, readerTheme, fontSize, fontFamily);
                void rendition.book.ready.then(async () => {
                  const cfi = pendingRestoreCfiRef.current;
                  if (cfi) {
                    try {
                      await rendition.display(cfi);
                    } catch {
                      /* invalid or stale CFI */
                    } finally {
                      pendingRestoreCfiRef.current = null;
                    }
                  }
                  try {
                    await rendition.book.locations.generate(1600);
                    locationsReadyRef.current = true;
                  } catch {
                    /* locations generation can fail on some EPUBs */
                  }
                });
              }}
              locationChanged={(epubcfi: string) => {
                if (ttsActiveRef.current) {
                  stopTtsRef.current?.();
                }

                let pct: number | null = null;
                if (locationsReadyRef.current) {
                  try {
                    pct = renditionRef.current?.book.locations.percentageFromCfi(epubcfi) ?? null;
                  } catch {
                    /* CFI may not resolve */
                  }
                }
                onLocationChanged(epubcfi, pct);
              }}
            />
          </div>
        </section>
      </div>

      {readProgress !== null ? (
        <footer
          className={cn(
            "border-t px-5 py-2.5 transition-colors duration-200",
            headerThemeClass[readerTheme],
          )}
        >
          <div className="mx-auto flex max-w-6xl items-center gap-3">
            <span className="inline-flex h-1.5 flex-1 overflow-hidden rounded-full bg-current/10">
              <span
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${Math.round(readProgress * 100)}%` }}
              />
            </span>
            <span className="shrink-0 text-[11px] tabular-nums opacity-60">
              {Math.round(readProgress * 100)}%
            </span>
          </div>
        </footer>
      ) : null}
    </>
  );
}
