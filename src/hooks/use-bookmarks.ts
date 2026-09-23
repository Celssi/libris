import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { Bookmark } from "@/lib/types";

async function fetchBookmarks(bookId: string): Promise<Bookmark[]> {
  const response = await apiFetch(`/api/library/book/${bookId}/bookmarks`);
  if (!response.ok) return [];
  const data = (await response.json()) as { bookmarks: Bookmark[] };
  return data.bookmarks;
}

export function useBookmarks(bookId: string) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchBookmarks(bookId)
      .then((result) => {
        if (!cancelled) setBookmarks(result);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookId]);

  const add = useCallback(
    async (cfi: string, label: string) => {
      try {
        const response = await apiFetch(`/api/library/book/${bookId}/bookmarks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cfi, label }),
        });
        if (!response.ok) return null;
        const data = (await response.json()) as { bookmark: Bookmark };
        setBookmarks((prev) => [data.bookmark, ...prev]);
        return data.bookmark;
      } catch {
        return null;
      }
    },
    [bookId],
  );

  const remove = useCallback(
    async (bookmarkId: string) => {
      try {
        const response = await apiFetch(`/api/library/book/${bookId}/bookmarks/${bookmarkId}`, {
          method: "DELETE",
        });
        if (!response.ok) return;
        setBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId));
      } catch {
        /* swallow */
      }
    },
    [bookId],
  );

  return { bookmarks, loading, add, remove };
}
