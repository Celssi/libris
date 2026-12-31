import { describe, expect, it } from 'vitest';
import {
  bookFormatFromPath,
  encodePdfLocation,
  inferBookFormat,
  parsePdfPage,
  pdfProgressPercentage,
} from '../book-format';

describe('bookFormatFromPath', () => {
  it('detects pdf and defaults to epub', () => {
    expect(bookFormatFromPath('Tekija - Kirja.pdf')).toBe('pdf');
    expect(bookFormatFromPath('Tekija - Kirja.epub')).toBe('epub');
  });
});

describe('inferBookFormat', () => {
  it('prefers stored format and falls back to the path', () => {
    expect(inferBookFormat({ format: 'pdf' })).toBe('pdf');
    expect(inferBookFormat({ filePath: 'a.pdf' })).toBe('pdf');
    expect(inferBookFormat({})).toBe('epub');
  });
});

describe('PDF locations', () => {
  it('encodes and parses page locations', () => {
    expect(encodePdfLocation(3)).toBe('pdf:page:3');
    expect(encodePdfLocation(3, 2)).toBe('pdf:page:3:hit:2');
    expect(parsePdfPage('pdf:page:3')).toBe(3);
    expect(parsePdfPage('pdf:page:3:hit:2')).toBe(3);
    expect(parsePdfPage('epubcfi(/6/4)')).toBeNull();
  });

  it('computes progress from the current page', () => {
    expect(pdfProgressPercentage(1, 4)).toBe(0.25);
    expect(pdfProgressPercentage(4, 4)).toBe(1);
    expect(pdfProgressPercentage(0, 4)).toBeNull();
  });
});
