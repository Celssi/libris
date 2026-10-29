const RESUME_BOOK_KEY = "libris:resumeBookId";
const RESUME_TAKEN_KEY = "libris:resumeTaken";

export function rememberOpenBook(bookId: string) {
  try {
    localStorage.setItem(RESUME_BOOK_KEY, bookId);
  } catch {
    /* private mode */
  }
}

export function forgetOpenBook() {
  try {
    localStorage.removeItem(RESUME_BOOK_KEY);
  } catch {
    /* private mode */
  }
}

export function readResumeBookId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const id = localStorage.getItem(RESUME_BOOK_KEY);
    return id && id.length > 0 ? id : null;
  } catch {
    return null;
  }
}

/**
 * Cold-start resume: return the open book once per tab/session.
 * After that, stay on the library even if localStorage still has an id
 * (React effect cleanup runs after the next page's useState initializer).
 */
export function takeResumeBookId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    if (sessionStorage.getItem(RESUME_TAKEN_KEY)) return null;
    const id = localStorage.getItem(RESUME_BOOK_KEY);
    if (!id) return null;
    sessionStorage.setItem(RESUME_TAKEN_KEY, "1");
    return id;
  } catch {
    return null;
  }
}
