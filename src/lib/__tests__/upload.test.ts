import { describe, expect, it } from 'vitest';
import {
  formatFromUploadName,
  inspectBookUpload,
  looksLikeBookBytes,
  looksLikeZip,
  MAX_BOOK_BYTES,
  objectNameFromUpload,
} from '../upload';
import { looksLikePdf } from '../book-format';

describe('objectNameFromUpload', () => {
  it('keeps a plain epub or pdf filename', () => {
    expect(objectNameFromUpload('Kirjailija - Nimi.epub')).toBe('Kirjailija - Nimi.epub');
    expect(objectNameFromUpload('Kirjailija - Nimi.pdf')).toBe('Kirjailija - Nimi.pdf');
  });

  it('strips directory prefixes and rejects other types', () => {
    expect(objectNameFromUpload('../../secret.epub')).toBe('secret.epub');
    expect(objectNameFromUpload('../../secret.pdf')).toBe('secret.pdf');
    expect(objectNameFromUpload('notes.txt')).toBeNull();
    expect(objectNameFromUpload('book.epub.part')).toBeNull();
    expect(objectNameFromUpload('book.pdf.part')).toBeNull();
    expect(objectNameFromUpload('.hidden.epub')).toBeNull();
  });
});

describe('inspectBookUpload', () => {
  it('flags missing, wrong type, empty and oversized files', () => {
    expect(inspectBookUpload(null)).toBe('missing');
    expect(inspectBookUpload({ name: 'a.txt', size: 12 })).toBe('not-book');
    expect(inspectBookUpload({ name: 'a.epub', size: 0 })).toBe('empty');
    expect(inspectBookUpload({ name: 'a.pdf', size: MAX_BOOK_BYTES + 1 })).toBe('too-large');
    expect(inspectBookUpload({ name: 'a.epub', size: 1200 })).toBeNull();
    expect(inspectBookUpload({ name: 'a.pdf', size: 1200 })).toBeNull();
  });
});

describe('looksLikeZip', () => {
  it('accepts a ZIP local header', () => {
    expect(looksLikeZip(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00]))).toBe(true);
    expect(looksLikeZip(new Uint8Array([0x00, 0x01, 0x02, 0x03]))).toBe(false);
  });
});

describe('looksLikePdf', () => {
  it('accepts a PDF header', () => {
    expect(looksLikePdf(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).toBe(true);
    expect(looksLikePdf(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toBe(false);
  });
});

describe('formatFromUploadName / looksLikeBookBytes', () => {
  it('maps filename to format and checks magic bytes', () => {
    expect(formatFromUploadName('a.pdf')).toBe('pdf');
    expect(formatFromUploadName('a.epub')).toBe('epub');
    expect(looksLikeBookBytes('pdf', new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]))).toBe(true);
    expect(looksLikeBookBytes('epub', new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toBe(true);
    expect(looksLikeBookBytes('pdf', new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toBe(false);
  });
});
