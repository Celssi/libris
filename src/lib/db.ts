import type { QueryDocumentSnapshot } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase-admin";
import type { AppSettings, Bookmark, LibraryBook, ReadingProgress } from "@/lib/types";

const BOOKS = "librisBooks";
const PROGRESS = "librisProgress";
const BOOKMARKS = "librisBookmarks";
const SETTINGS = "librisSettings";
const SETTINGS_ID = "app";

const DEFAULT_SETTINGS: Omit<AppSettings, "updatedAt"> = {
  themeMode: "dark",
  readerTheme: "light",
  readerFontSize: 100,
  readerFontFamily: "serif",
  readerBionic: true,
};

type BookDoc = {
  filePath: string;
  title: string;
  author: string;
  isRead?: boolean;
  language?: string | null;
  identifier?: string | null;
  folderName?: string | null;
  seriesName?: string | null;
  seriesIndex?: string | null;
  fileSize: number;
  mtimeMs: number;
  lastScannedAt: string;
};

function toBook(id: string, data: BookDoc): LibraryBook {
  return {
    id,
    filePath: data.filePath,
    title: data.title,
    author: data.author,
    isRead: Boolean(data.isRead),
    language: data.language ?? null,
    identifier: data.identifier ?? null,
    folderName: data.folderName ?? null,
    seriesName: data.seriesName ?? null,
    seriesIndex: data.seriesIndex ?? null,
    fileSize: data.fileSize,
    mtimeMs: data.mtimeMs,
    lastScannedAt: data.lastScannedAt,
  };
}

export async function getAppSettings(): Promise<AppSettings> {
  const snap = await getAdminDb().collection(SETTINGS).doc(SETTINGS_ID).get();
  if (!snap.exists) {
    return {
      ...DEFAULT_SETTINGS,
      updatedAt: new Date().toISOString(),
    };
  }

  const data = snap.data() ?? {};
  const validReaderThemes = new Set(["light", "dark", "sepia"]);
  const validFontFamilies = new Set(["serif", "sans-serif", "monospace"]);
  const fontSize = Number(data.readerFontSize);

  return {
    themeMode: data.themeMode === "light" ? "light" : "dark",
    readerTheme: validReaderThemes.has(data.readerTheme) ? data.readerTheme : "light",
    readerFontSize: fontSize >= 80 && fontSize <= 150 ? fontSize : 100,
    readerFontFamily: validFontFamilies.has(data.readerFontFamily)
      ? data.readerFontFamily
      : "serif",
    readerBionic: data.readerBionic !== false,
    updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : new Date().toISOString(),
  };
}

export async function updateAppSettings(
  input: Partial<
    Pick<
      AppSettings,
      "themeMode" | "readerTheme" | "readerFontSize" | "readerFontFamily" | "readerBionic"
    >
  >,
) {
  const current = await getAppSettings();
  const next: AppSettings = {
    themeMode: input.themeMode ?? current.themeMode,
    readerTheme: input.readerTheme ?? current.readerTheme,
    readerFontSize: input.readerFontSize ?? current.readerFontSize,
    readerFontFamily: input.readerFontFamily ?? current.readerFontFamily,
    readerBionic: input.readerBionic ?? current.readerBionic,
    updatedAt: new Date().toISOString(),
  };

  await getAdminDb().collection(SETTINGS).doc(SETTINGS_ID).set(next, { merge: true });
  return next;
}

function compareSeriesIndex(a: string | null, b: string | null) {
  const aNum = a && /^[0-9]/.test(a) && a.trim() !== "" ? Number.parseInt(a, 10) : 999999;
  const bNum = b && /^[0-9]/.test(b) && b.trim() !== "" ? Number.parseInt(b, 10) : 999999;
  if (aNum !== bNum) return aNum - bNum;
  return (a ?? "").localeCompare(b ?? "", undefined, { sensitivity: "base" });
}

function compareSeriesThenTitle(a: LibraryBook, b: LibraryBook) {
  const aHasSeries = Boolean(a.seriesName?.trim());
  const bHasSeries = Boolean(b.seriesName?.trim());
  if (aHasSeries !== bHasSeries) return aHasSeries ? -1 : 1;
  const series = (a.seriesName ?? "").localeCompare(b.seriesName ?? "", undefined, {
    sensitivity: "base",
  });
  if (series !== 0) return series;
  const index = compareSeriesIndex(a.seriesIndex, b.seriesIndex);
  if (index !== 0) return index;
  const title = a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
  if (title !== 0) return title;
  return a.author.localeCompare(b.author, undefined, { sensitivity: "base" });
}

export async function listBooks(filters: {
  search?: string;
  author?: string;
  readStatus?: "all" | "read" | "unread";
  sort?: "recent" | "title" | "author" | "series";
}): Promise<
  Array<
    LibraryBook & { progress: { cfi: string; percentage: number | null; updatedAt: string } | null }
  >
> {
  const db = getAdminDb();
  const [booksSnap, progressSnap] = await Promise.all([
    db.collection(BOOKS).get(),
    db.collection(PROGRESS).get(),
  ]);

  const progressByBook = new Map(
    progressSnap.docs.map((doc: QueryDocumentSnapshot) => {
      const data = doc.data();
      return [
        doc.id,
        {
          cfi: data.cfi as string,
          percentage: (data.percentage as number | null) ?? null,
          updatedAt: data.updatedAt as string,
        },
      ];
    }),
  );

  type CatalogRow = LibraryBook & {
    progress: { cfi: string; percentage: number | null; updatedAt: string } | null;
  };

  let rows: CatalogRow[] = booksSnap.docs.map((doc: QueryDocumentSnapshot) => {
    const book = toBook(doc.id, doc.data() as BookDoc);
    const progress = progressByBook.get(doc.id) ?? null;
    return { ...book, progress };
  });

  if (filters.search) {
    const value = filters.search.toLowerCase();
    rows = rows.filter(
      (book) =>
        book.title.toLowerCase().includes(value) ||
        book.author.toLowerCase().includes(value) ||
        (book.seriesName ?? "").toLowerCase().includes(value) ||
        (book.folderName ?? "").toLowerCase().includes(value),
    );
  }

  if (filters.author) {
    rows = rows.filter((book) => book.author === filters.author);
  }

  if (filters.readStatus === "read") {
    rows = rows.filter((book) => book.isRead);
  } else if (filters.readStatus === "unread") {
    rows = rows.filter((book) => !book.isRead);
  }

  if (filters.sort === "title") {
    rows.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" }));
  } else if (filters.sort === "series") {
    rows.sort(compareSeriesThenTitle);
  } else if (filters.sort === "author") {
    rows.sort((a, b) => {
      const author = a.author.localeCompare(b.author, undefined, { sensitivity: "base" });
      if (author !== 0) return author;
      return compareSeriesThenTitle(a, b);
    });
  } else {
    rows.sort((a, b) => {
      const aTime = a.progress?.updatedAt ?? a.lastScannedAt;
      const bTime = b.progress?.updatedAt ?? b.lastScannedAt;
      const byTime = bTime.localeCompare(aTime);
      if (byTime !== 0) return byTime;
      return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
    });
  }

  return rows;
}

export async function listAuthors(): Promise<string[]> {
  const snap = await getAdminDb().collection(BOOKS).get();
  const authors = snap.docs.map((doc: QueryDocumentSnapshot) =>
    String((doc.data() as BookDoc).author ?? ""),
  );
  return [...new Set(authors.filter((author) => author.length > 0))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
}

export async function getBookById(id: string): Promise<LibraryBook | null> {
  const snap = await getAdminDb().collection(BOOKS).doc(id).get();
  if (!snap.exists) {
    return null;
  }
  return toBook(snap.id, snap.data() as BookDoc);
}

export type BookRecord = {
  id: string;
  filePath: string;
  mtimeMs: number;
  fileSize: number;
  title: string;
  author: string;
  seriesName: string | null;
  seriesIndex: string | null;
};

export async function listBookRecords(): Promise<BookRecord[]> {
  const snap = await getAdminDb().collection(BOOKS).get();
  return snap.docs.map((doc: QueryDocumentSnapshot) => {
    const data = doc.data() as BookDoc;
    return {
      id: doc.id,
      filePath: data.filePath,
      mtimeMs: data.mtimeMs,
      fileSize: data.fileSize,
      title: data.title,
      author: data.author,
      seriesName: data.seriesName ?? null,
      seriesIndex: data.seriesIndex ?? null,
    };
  });
}

export async function upsertBook(
  book: Omit<LibraryBook, "isRead"> & { isRead?: boolean },
  options?: { preserveReadStatus?: boolean },
) {
  const ref = getAdminDb().collection(BOOKS).doc(book.id);
  const existing = await ref.get();
  const isRead =
    options?.preserveReadStatus && existing.exists
      ? Boolean(existing.data()?.isRead)
      : Boolean(book.isRead);

  await ref.set(
    {
      filePath: book.filePath,
      title: book.title,
      author: book.author,
      language: book.language,
      identifier: book.identifier,
      folderName: book.folderName,
      seriesName: book.seriesName,
      seriesIndex: book.seriesIndex,
      fileSize: book.fileSize,
      mtimeMs: book.mtimeMs,
      lastScannedAt: book.lastScannedAt,
      isRead,
    },
    { merge: true },
  );
}

export async function updateBookMetadata(
  id: string,
  input: {
    title: string;
    author: string;
    folderName: string | null;
    seriesName: string | null;
    seriesIndex: string | null;
    lastScannedAt: string;
  },
) {
  await getAdminDb().collection(BOOKS).doc(id).update(input);
}

export async function deleteBook(id: string) {
  const db = getAdminDb();
  const bookmarks = await db.collection(BOOKMARKS).where("bookId", "==", id).get();
  const batch = db.batch();
  batch.delete(db.collection(BOOKS).doc(id));
  batch.delete(db.collection(PROGRESS).doc(id));
  for (const doc of bookmarks.docs as QueryDocumentSnapshot[]) {
    batch.delete(doc.ref);
  }
  await batch.commit();
}

export async function getProgress(bookId: string): Promise<ReadingProgress | null> {
  const snap = await getAdminDb().collection(PROGRESS).doc(bookId).get();
  if (!snap.exists) {
    return null;
  }
  const data = snap.data() ?? {};
  return {
    bookId,
    cfi: data.cfi as string,
    percentage: (data.percentage as number | null) ?? null,
    updatedAt: data.updatedAt as string,
  };
}

export async function upsertProgress(bookId: string, cfi: string, percentage: number | null) {
  const updatedAt = new Date().toISOString();
  await getAdminDb().collection(PROGRESS).doc(bookId).set({
    bookId,
    cfi,
    percentage,
    updatedAt,
  });
  return getProgress(bookId);
}

export async function deleteProgress(bookId: string) {
  const ref = getAdminDb().collection(PROGRESS).doc(bookId);
  const snap = await ref.get();
  if (!snap.exists) {
    return false;
  }
  await ref.delete();
  return true;
}

export async function updateBookReadStatus(bookId: string, isRead: boolean) {
  const ref = getAdminDb().collection(BOOKS).doc(bookId);
  const snap = await ref.get();
  if (!snap.exists) {
    return null;
  }
  await ref.update({ isRead });
  return getBookById(bookId);
}

export async function listBookmarks(bookId: string): Promise<Bookmark[]> {
  const snap = await getAdminDb().collection(BOOKMARKS).where("bookId", "==", bookId).get();

  return snap.docs
    .map((doc: QueryDocumentSnapshot) => {
      const data = doc.data();
      return {
        id: doc.id,
        bookId: data.bookId as string,
        cfi: data.cfi as string,
        label: (data.label as string) ?? "",
        createdAt: data.createdAt as string,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createBookmark(
  bookId: string,
  cfi: string,
  label: string,
): Promise<Bookmark> {
  const createdAt = new Date().toISOString();
  const ref = await getAdminDb().collection(BOOKMARKS).add({
    bookId,
    cfi,
    label,
    createdAt,
  });

  return {
    id: ref.id,
    bookId,
    cfi,
    label,
    createdAt,
  };
}

export async function deleteBookmark(bookmarkId: string, bookId: string): Promise<boolean> {
  const ref = getAdminDb().collection(BOOKMARKS).doc(bookmarkId);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.bookId !== bookId) {
    return false;
  }
  await ref.delete();
  return true;
}
