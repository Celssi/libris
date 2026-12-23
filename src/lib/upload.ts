/** EPUB upload limits shared by the UI and the API. */
export const MAX_EPUB_BYTES = 30 * 1024 * 1024;
export const MAX_EPUB_MB = 30;
export const MAX_UPLOAD_BODY_BYTES = MAX_EPUB_BYTES + 1024 * 1024;

const ZIP_LOCAL = [0x50, 0x4b, 0x03, 0x04];

export function objectNameFromUpload(filename: string): string | null {
  const base = filename.replaceAll("\\", "/").split("/").pop()?.trim() ?? "";
  if (!base || base.includes("\0") || base.startsWith(".")) {
    return null;
  }
  if (base.length > 180) {
    return null;
  }
  const lower = base.toLowerCase();
  if (!lower.endsWith(".epub") || lower.endsWith(".epub.part")) {
    return null;
  }
  if (lower.startsWith("_libris/")) {
    return null;
  }
  return base;
}

export function looksLikeZip(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return (
    bytes[0] === ZIP_LOCAL[0] &&
    bytes[1] === ZIP_LOCAL[1] &&
    bytes[2] === ZIP_LOCAL[2] &&
    bytes[3] === ZIP_LOCAL[3]
  );
}

export type EpubUploadIssue = "missing" | "not-epub" | "too-large" | "empty";

export function inspectEpubUpload(
  file: { name: string; size: number } | null,
): EpubUploadIssue | null {
  if (!file) return "missing";
  if (!objectNameFromUpload(file.name)) return "not-epub";
  if (file.size <= 0) return "empty";
  if (file.size > MAX_EPUB_BYTES) return "too-large";
  return null;
}
