import type { Book } from "@/components/reader/reader-styles";

const DB_NAME = "libris-offline";
const STORE = "current-book";
const RECORD_KEY = "current";

export type OfflineBookRecord = {
  id: string;
  book: Book;
  content: ArrayBuffer;
  cfi: string | null;
  savedAt: number;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB"));
  });
}

function toArrayBuffer(value: unknown): ArrayBuffer | null {
  if (value instanceof ArrayBuffer) return value;
  if (ArrayBuffer.isView(value)) {
    const view = value as ArrayBufferView;
    const copy = new Uint8Array(view.byteLength);
    copy.set(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
    return copy.buffer;
  }
  return null;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB"));
  });
}

/** Keeps only the currently opened EPUB so a later offline open can reuse it. */
export async function saveOfflineBook(record: Omit<OfflineBookRecord, "savedAt">): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    await requestToPromise(store.clear());
    await requestToPromise(
      store.put({ ...record, savedAt: Date.now() } satisfies OfflineBookRecord, RECORD_KEY),
    );
    db.close();
  } catch {
    /* quota or private mode */
  }
}

export async function updateOfflineCfi(id: string, cfi: string): Promise<void> {
  const current = await readOfflineBook(id);
  if (!current) return;
  await saveOfflineBook({ ...current, cfi });
}

export async function readOfflineBook(id: string): Promise<OfflineBookRecord | null> {
  if (typeof indexedDB === "undefined") return null;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, "readonly");
    const value = await requestToPromise(tx.objectStore(STORE).get(RECORD_KEY));
    db.close();
    if (!value || typeof value !== "object") return null;
    const record = value as OfflineBookRecord;
    if (record.id !== id) return null;
    const content = toArrayBuffer(record.content);
    if (!content) return null;
    return { ...record, content };
  } catch {
    return null;
  }
}
