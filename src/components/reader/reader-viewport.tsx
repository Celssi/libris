"use client";

import type { Contents, Location, NavItem, Rendition } from "epubjs";
import { Minimize2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { applyBionic, clearBionic } from "@/lib/bionic";
import { shouldTurnPage } from "@/lib/reader-page-turn";
import { Button } from "@/components/ui/button";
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

function resizeRendition(rendition: Rendition) {
  const container = (rendition as Rendition & { manager?: { container?: HTMLElement } }).manager
    ?.container;
  // The stage locks its own pixel size, so measure the inset parent instead.
  const box = container?.parentElement ?? container;
  const width = Math.floor(box?.clientWidth ?? 0);
  const height = Math.floor(box?.clientHeight ?? 0);
  if (width < 1 || height < 1) return;
  try {
    rendition.resize(width, height);
  } catch {
    /* rendition not ready */
  }
}

function attachPageSwipe(rendition: Rendition) {
  rendition.hooks.content.register((contents: Contents) => {
    const doc = contents.document;
    let startX = 0;
    let startY = 0;
    let startAt = 0;
    let tracking = false;

    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        tracking = false;
        return;
      }
      const touch = event.touches[0];
      if (!touch) return;
      startX = touch.clientX;
      startY = touch.clientY;
      startAt = event.timeStamp;
      tracking = true;
    };

    const onEnd = (event: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const touch = event.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (event.timeStamp - startAt > 500) return;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
      if (dx < 0) void rendition.next();
      else void rendition.prev();
    };

    const stop = () => {
      tracking = false;
    };

    doc.addEventListener("touchstart", onStart, { passive: true });
    doc.addEventListener("touchend", onEnd, { passive: true });
    doc.addEventListener("touchcancel", stop, { passive: true });
  });
}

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
  bionic: boolean;
  location: string | null;
  readProgress: number | null;
  renditionRef: React.MutableRefObject<Rendition | null>;
  pendingRestoreCfiRef: React.MutableRefObject<string | null>;
  locationsReadyRef: React.MutableRefObject<boolean>;
  ttsActiveRef: React.MutableRefObject<boolean>;
  stopTtsRef: React.MutableRefObject<(() => void) | null>;
  onLocationChanged: (cfi: string, percentage: number | null) => void;
  immersive: boolean;
  onExitFullscreen: () => void;
};

export function ReaderViewport({
  readerData,
  readerTheme,
  fontSize,
  fontFamily,
  bionic,
  location,
  readProgress,
  renditionRef,
  pendingRestoreCfiRef,
  locationsReadyRef,
  ttsActiveRef,
  stopTtsRef,
  onLocationChanged,
  immersive,
  onExitFullscreen,
}: ReaderViewportProps) {
  const isDesktop = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, () => false);
  const bionicRef = useRef(bionic);
  useLayoutEffect(() => {
    bionicRef.current = bionic;
  }, [bionic]);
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
        maxWidth: isDesktop && !immersive ? 800 : "100%",
        width: "100%",
        marginLeft: "auto",
        marginRight: "auto",
        background: readerAreaBg[readerTheme],
        transition: "background 0.2s ease",
      },
      reader: {
        ...baseReaderStyles.reader,
        left: immersive ? 60 : isDesktop ? 24 : 8,
        right: immersive ? 60 : isDesktop ? 24 : 8,
        top: immersive ? 56 : isDesktop ? 50 : 12,
        bottom: immersive ? 24 : isDesktop ? 20 : 8,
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
        zIndex: 30,
      },
      tocBackground: {
        ...baseReaderStyles.tocBackground,
        display: isDesktop ? "none" : "block",
      },
    }),
    [immersive, isDesktop, readerTheme, toc],
  );

  useLayoutEffect(() => {
    if (!rendition) return;
    const resize = () => resizeRendition(rendition);
    resize();
    const frame = requestAnimationFrame(resize);
    const timer = window.setTimeout(resize, 280);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [immersive, isDesktop, rendition]);

  useEffect(() => {
    if (!rendition) return;
    const pages = rendition.getContents() as unknown as Contents[];
    const changed = pages.some((page) =>
      bionic ? applyBionic(page.document) : clearBionic(page.document),
    );
    if (!changed) return;
    const frame = requestAnimationFrame(() => resizeRendition(rendition));
    return () => cancelAnimationFrame(frame);
  }, [bionic, rendition]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Escape") return;

      const target = event.target;
      if (
        target instanceof Element &&
        (target.closest("[data-reader-tools-panel]") ||
          target.closest("[data-radix-popper-content-wrapper]"))
      ) {
        return;
      }

      const direction = shouldTurnPage(event.key, target instanceof Element ? target : null);
      if (!direction) return;

      const active = renditionRef.current;
      if (!active) return;
      // Same calls as the swipe handler, so TTS keeps resuming from the
      // current page. next()/prev() can reject at the book boundary; the
      // rejection is expected and must not crash the reader.
      const turn = direction === "next" ? active.next() : active.prev();
      turn.catch(() => {
        /* at book boundary the rendition rejects; ignore */
      });
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [renditionRef]);

  return (
    <>
      <div className="relative flex min-h-0 flex-1">
        {isDesktop && !immersive && tocItems.length > 0 ? (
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
            {immersive ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="absolute top-3 right-3 z-[300] h-9 w-9 rounded-full p-0 shadow-raised"
                aria-label={copy.reader.exitFullscreen}
                onClick={onExitFullscreen}
              >
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : null}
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
                attachPageSwipe(rendition);
                rendition.hooks.content.register((contents: Contents) => {
                  if (!bionicRef.current || !applyBionic(contents.document)) return;
                  requestAnimationFrame(() => resizeRendition(rendition));
                });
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

      {readProgress !== null && !immersive ? (
        <footer
          className={cn(
            "border-t px-5 py-2.5 transition-colors duration-200",
            headerThemeClass[readerTheme],
          )}
        >
          <div className="mx-auto flex max-w-6xl items-center gap-3">
            <span className="inline-flex h-1.5 flex-1 overflow-hidden rounded-full bg-current/10">
              <span
                className="h-full rounded-full bg-accent transition-[width] duration-300"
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
