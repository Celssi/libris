import { ReactReaderStyle } from 'react-reader';
import type { ReaderFontFamily, ReaderTheme } from '@/lib/types';

export type Book = {
  id: string;
  title: string;
  author: string;
  language: string | null;
  seriesName?: string | null;
  seriesIndex?: string | null;
  format?: 'epub' | 'pdf';
};

export type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; book: Book }
  | { kind: 'not-found' }
  | { kind: 'error'; message: string };

export type SaveState = { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved' } | { kind: 'error'; message: string };

export const baseReaderStyles = {
  ...ReactReaderStyle,
  readerArea: {
    ...ReactReaderStyle.readerArea,
    maxWidth: 1200,
    margin: '0 auto',
  },
  reader: {
    ...ReactReaderStyle.reader,
    left: 110,
    right: 110,
  },
  tocArea: {
    ...ReactReaderStyle.tocArea,
    background: '#ece5db',
  },
  tocAreaButton: {
    ...ReactReaderStyle.tocAreaButton,
    color: '#4d4238',
    borderBottom: '1px solid #d9ccba',
    fontWeight: 500,
  },
  tocButtonBar: {
    ...ReactReaderStyle.tocButtonBar,
    background: '#8f7b64',
  },
};

export const readerEpubOptions = {
  flow: 'paginated' as const,
  spread: 'none' as const,
  minSpreadWidth: 9_999,
  ignoreClass: 'bionic',
};

const epubThemeStyles: Record<ReaderTheme, Record<string, Record<string, string>>> = {
  light: {
    body: { color: '#1a1612 !important', background: '#faf8f0 !important' },
    'a:link': { color: '#8f7b64 !important' },
  },
  dark: {
    body: { color: '#d4d0c8 !important', background: '#1c1b1a !important' },
    'a:link': { color: '#c9a96e !important' },
  },
  sepia: {
    body: { color: '#3d3229 !important', background: '#f5ead0 !important' },
    'a:link': { color: '#7a6040 !important' },
  },
};

export const readerAreaBg: Record<ReaderTheme, string> = {
  light: '#faf8f0',
  dark: '#1c1b1a',
  sepia: '#f5ead0',
};

export const tocTheme: Record<ReaderTheme, { bg: string; color: string; border: string; bar: string }> = {
  light: { bg: '#ece5db', color: '#4d4238', border: '#d9ccba', bar: '#8f7b64' },
  dark: { bg: '#2a2826', color: '#c4bfb8', border: '#3d3a37', bar: '#6b6257' },
  sepia: { bg: '#ede0c4', color: '#4d3f2c', border: '#d9c9a6', bar: '#8a7656' },
};

export const headerThemeClass: Record<ReaderTheme, string> = {
  light: 'bg-paper-raised/85 border-rule text-ink',
  dark: 'bg-[#242321]/90 border-[#3d3a37] text-[#d4d0c8]',
  sepia: 'bg-[#ede0c4]/90 border-[#d9c9a6] text-[#3d3229]',
};

export const pageThemeClass: Record<ReaderTheme, string> = {
  light: 'bg-paper text-ink',
  dark: 'bg-[#1c1b1a] text-[#d4d0c8]',
  sepia: 'bg-[#f5ead0] text-[#3d3229]',
};

export function subscribeDesktop(callback: () => void) {
  const mediaQuery = window.matchMedia('(min-width: 1024px)');
  mediaQuery.addEventListener('change', callback);
  return () => mediaQuery.removeEventListener('change', callback);
}

export function getDesktopSnapshot() {
  return window.matchMedia('(min-width: 1024px)').matches;
}

export function applyEpubTheme(
  rendition: import('epubjs').Rendition,
  theme: ReaderTheme,
  size: number,
  family: ReaderFontFamily,
) {
  const styles = {
    ...epubThemeStyles[theme],
    body: {
      ...epubThemeStyles[theme].body,
      'font-size': `${size}% !important`,
      'font-family': `${family} !important`,
    },
    'b.bionic': {
      'font-weight': '700 !important',
    },
  };
  rendition.themes.default(styles);
}
