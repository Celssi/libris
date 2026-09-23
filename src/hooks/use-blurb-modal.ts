import { useCallback, useEffect, useState } from "react";
import type { CatalogBook } from "@/components/library/types";
import { apiFetch } from "@/lib/api";
import { stripReadingOrderPrefix } from "@/lib/title";

type BlurbResponse = {
  blurb: string | null;
  source: string | null;
  via: "isbn" | "search" | null;
  openLibraryRating: number | null;
  openLibraryRatingsCount: number | null;
  openLibraryWorkKey: string | null;
  googleRating: number | null;
  googleRatingsCount: number | null;
  googleRatingVia: "isbn" | "search" | null;
  googleInfoLink: string | null;
};

type BlurbModalState = {
  book: CatalogBook | null;
  blurb: string | null;
  error: string | null;
  openLibraryRating: number | null;
  openLibraryRatingsCount: number | null;
  openLibraryWorkKey: string | null;
  googleRating: number | null;
  googleRatingsCount: number | null;
  googleInfoLink: string | null;
  loadingBookId: string | null;
};

const emptyState: BlurbModalState = {
  book: null,
  blurb: null,
  error: null,
  openLibraryRating: null,
  openLibraryRatingsCount: null,
  openLibraryWorkKey: null,
  googleRating: null,
  googleRatingsCount: null,
  googleInfoLink: null,
  loadingBookId: null,
};

export function useBlurbModal() {
  const [state, setState] = useState<BlurbModalState>(emptyState);

  const displayTitle = state.book ? stripReadingOrderPrefix(state.book.title) : "";

  const open = useCallback(async (book: CatalogBook) => {
    setState({ ...emptyState, book, loadingBookId: book.id });

    try {
      const response = await apiFetch(`/api/library/book/${book.id}/blurb`);
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? `Request failed with ${response.status}`);
      }
      const data = (await response.json()) as BlurbResponse;
      setState((prev) =>
        prev.book?.id === book.id
          ? {
              ...prev,
              blurb: data.blurb,
              openLibraryRating: data.openLibraryRating,
              openLibraryRatingsCount: data.openLibraryRatingsCount,
              openLibraryWorkKey: data.openLibraryWorkKey,
              googleRating: data.googleRating,
              googleRatingsCount: data.googleRatingsCount,
              googleInfoLink: data.googleInfoLink,
              loadingBookId: null,
            }
          : prev,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setState((prev) =>
        prev.book?.id === book.id ? { ...prev, error: message, loadingBookId: null } : prev,
      );
    }
  }, []);

  const close = useCallback(() => {
    setState(emptyState);
  }, []);

  useEffect(() => {
    if (!state.book) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.book, close]);

  return { ...state, displayTitle, open, close };
}
