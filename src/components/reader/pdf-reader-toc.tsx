'use client';

import { useEffect, useMemo, useRef } from 'react';
import { tocTheme } from '@/components/reader/reader-styles';
import { copy } from '@/lib/copy';
import type { PdfTocItem } from '@/lib/pdf-outline';
import type { ReaderTheme } from '@/lib/types';
import { cn } from '@/lib/utils';

type PdfReaderTocProps = {
  toc: PdfTocItem[];
  currentPage: number;
  readerTheme: ReaderTheme;
  onNavigate: (page: number) => void;
};

export function PdfReaderToc({ toc, currentPage, readerTheme, onNavigate }: PdfReaderTocProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const theme = tocTheme[readerTheme];

  const activeId = useMemo(() => {
    let best: PdfTocItem | null = null;
    for (const item of toc) {
      if (item.page > currentPage) continue;
      if (!best || item.page > best.page) best = item;
    }
    return best?.id ?? null;
  }, [currentPage, toc]);

  useEffect(() => {
    listRef.current
      ?.querySelector('[aria-current="location"]')
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeId]);

  return (
    <nav
      aria-label={copy.reader.contents}
      className='w-64 shrink-0 overflow-y-auto border-r transition-colors duration-200'
      style={{ background: theme.bg, color: theme.color, borderColor: theme.border }}
    >
      <p className='px-5 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-[0.14em] opacity-60'>
        {copy.reader.contents}
      </p>
      <ol ref={listRef} className='pb-6'>
        {toc.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id}>
              <button
                type='button'
                onClick={() => onNavigate(item.page)}
                aria-current={active ? 'location' : undefined}
                className={cn(
                  'block w-full border-l-[3px] py-2.5 pr-4 text-left text-[13px] leading-snug transition-colors',
                  active ? 'border-accent font-semibold' : 'border-transparent opacity-80 hover:opacity-100',
                )}
                style={{
                  paddingLeft: `${1.25 + item.depth * 0.875}rem`,
                  background: active ? theme.border : undefined,
                }}
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
