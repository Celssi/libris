const RESUME_BOOK_KEY = "libris:resumeBookId";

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
