'use client';

import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { ChevronLeft, ChevronRight, Minimize2 } from 'lucide-react';
import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { PdfReaderToc } from '@/components/reader/pdf-reader-toc';
import {
  getDesktopSnapshot,
  headerThemeClass,
  readerAreaBg,
  subscribeDesktop,
} from '@/components/reader/reader-styles';
import { encodePdfLocation, parsePdfPage, pdfProgressPercentage } from '@/lib/book-format';
import { copy, pdfPageLabel } from '@/lib/copy';
import { loadPdfOutline, type PdfTocItem } from '@/lib/pdf-outline';
import { openPdfFromBuffer } from '@/lib/pdf/client';
import { isReaderChromeTarget, isSpaceActivationTarget, shouldTurnPage } from '@/lib/reader-page-turn';
import type { ReaderTheme } from '@/lib/types';
import { cn } from '@/lib/utils';

const PAGE_FILTER: Record<ReaderTheme, string | undefined> = {
  light: undefined,
  dark: 'invert(1) hue-rotate(180deg)',
  sepia: 'sepia(0.35)',
};

type PdfReaderViewportProps = {
  readerData: ArrayBuffer;
  readerTheme: ReaderTheme;
  zoom: number;
  location: string | null;
  readProgress: number | null;
  pdfDocRef: React.MutableRefObject<PDFDocumentProxy | null>;
  pendingRestoreCfiRef: React.MutableRefObject<string | null>;
  onLocationChanged: (cfi: string, percentage: number | null) => void;
  immersive: boolean;
  onExitFullscreen: () => void;
};

export function PdfReaderViewport({
  readerData,
  readerTheme,
  zoom,
  location,
  readProgress,
  pdfDocRef,
  pendingRestoreCfiRef,
  onLocationChanged,
  immersive,
  onExitFullscreen,
}: PdfReaderViewportProps) {
  const isDesktop = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, () => false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [tocItems, setTocItems] = useState<PdfTocItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const page = Math.min(pageCount || 1, Math.max(1, parsePdfPage(location) ?? 1));

  const goToPage = useCallback(
    (nextPage: number) => {
      if (pageCount < 1) return;
      const clamped = Math.min(pageCount, Math.max(1, nextPage));
      onLocationChanged(encodePdfLocation(clamped), pdfProgressPercentage(clamped, pageCount));
    },
    [onLocationChanged, pageCount],
  );

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => Promise<void>) | null = null;

    void (async () => {
      try {
        const opened = await openPdfFromBuffer(readerData);
        if (cancelled) {
          await opened.destroy();
          return;
        }
        destroy = opened.destroy;
        pdfDocRef.current = opened.doc;
        setDoc(opened.doc);
        setPageCount(opened.doc.numPages);
        const restored = parsePdfPage(pendingRestoreCfiRef.current) ?? parsePdfPage(location) ?? 1;
        const startPage = Math.min(opened.doc.numPages, Math.max(1, restored));
        pendingRestoreCfiRef.current = null;
        onLocationChanged(encodePdfLocation(startPage), pdfProgressPercentage(startPage, opened.doc.numPages));
        const outline = await loadPdfOutline(opened.doc);
        if (!cancelled) setTocItems(outline);
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : copy.reader.openFailed);
        }
      }
    })();

    return () => {
      cancelled = true;
      pdfDocRef.current = null;
      renderTaskRef.current?.cancel();
      void destroy?.();
    };
    // Load once per book buffer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readerData]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      setStageSize({ width: stage.clientWidth, height: stage.clientHeight });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!doc || !canvasRef.current || stageSize.width < 1 || stageSize.height < 1) return;
    let cancelled = false;

    void (async () => {
      const pdfPage = await doc.getPage(page);
      if (cancelled || !canvasRef.current) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const fit = Math.min((stageSize.width - 24) / base.width, (stageSize.height - 24) / base.height);
      const scale = Math.max(0.2, fit * (zoom / 100));
      const viewport = pdfPage.getViewport({ scale });
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (!context) return;
      const outputScale = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;
      renderTaskRef.current?.cancel();
      const task = pdfPage.render({
        canvasContext: context,
        canvas,
        viewport,
        transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
      });
      renderTaskRef.current = task;
      try {
        await task.promise;
      } catch {
        /* cancelled or page changed */
      }
    })();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [doc, page, stageSize.height, stageSize.width, zoom]);

  const turnPage = useEffectEvent((direction: 'next' | 'prev') => {
    goToPage(direction === 'next' ? page + 1 : page - 1);
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (isReaderChromeTarget(target)) return;
      const direction = shouldTurnPage(event.key, target);
      if (!direction) return;
      if (event.key === ' ' && isSpaceActivationTarget(target)) return;
      event.preventDefault();
      turnPage(direction);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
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
      turnPage(dx < 0 ? 'next' : 'prev');
    };

    stage.addEventListener('touchstart', onStart, { passive: true });
    stage.addEventListener('touchend', onEnd, { passive: true });
    return () => {
      stage.removeEventListener('touchstart', onStart);
      stage.removeEventListener('touchend', onEnd);
    };
  }, []);

  if (loadError) {
    return <div className='grid flex-1 place-items-center px-6 text-center text-sm text-ink-muted'>{loadError}</div>;
  }

  return (
    <>
      <div className='relative flex min-h-0 flex-1'>
        {isDesktop && !immersive && tocItems.length > 0 ? (
          <PdfReaderToc
            toc={tocItems}
            currentPage={page}
            readerTheme={readerTheme}
            onNavigate={(nextPage) => goToPage(nextPage)}
          />
        ) : null}
        <section className='relative flex-1'>
          <div
            ref={stageRef}
            className='absolute inset-0 overflow-auto'
            style={{ background: readerAreaBg[readerTheme] }}
          >
            {immersive ? (
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='absolute top-3 right-3 z-[300] h-9 w-9 rounded-full p-0 shadow-raised'
                aria-label={copy.reader.exitFullscreen}
                onClick={onExitFullscreen}
              >
                <Minimize2 className='h-4 w-4' aria-hidden='true' />
              </Button>
            ) : null}
            <div className='flex min-h-full items-center justify-center p-3'>
              <canvas
                ref={canvasRef}
                aria-label={pageCount > 0 ? pdfPageLabel(page, pageCount) : copy.reader.preparing}
                style={{ filter: PAGE_FILTER[readerTheme] }}
              />
            </div>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='absolute top-1/2 left-3 z-20 h-10 w-10 -translate-y-1/2 rounded-full p-0 shadow-raised'
              aria-label={copy.reader.previousPage}
              disabled={page <= 1}
              onClick={() => goToPage(page - 1)}
            >
              <ChevronLeft className='h-4 w-4' aria-hidden='true' />
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='absolute top-1/2 right-3 z-20 h-10 w-10 -translate-y-1/2 rounded-full p-0 shadow-raised'
              aria-label={copy.reader.nextPage}
              disabled={pageCount > 0 && page >= pageCount}
              onClick={() => goToPage(page + 1)}
            >
              <ChevronRight className='h-4 w-4' aria-hidden='true' />
            </Button>
          </div>
        </section>
      </div>

      {!immersive ? (
        <footer className={cn('border-t px-5 py-2.5 transition-colors duration-200', headerThemeClass[readerTheme])}>
          <div className='mx-auto flex max-w-6xl items-center gap-3'>
            <span className='inline-flex h-1.5 flex-1 overflow-hidden rounded-full bg-current/10'>
              <span
                className='h-full rounded-full bg-accent transition-[width] duration-300'
                style={{ width: `${Math.round((readProgress ?? 0) * 100)}%` }}
              />
            </span>
            <span className='shrink-0 text-[11px] tabular-nums opacity-60'>
              {pageCount > 0 ? pdfPageLabel(page, pageCount) : copy.reader.preparing}
            </span>
          </div>
        </footer>
      ) : null}
    </>
  );
}
