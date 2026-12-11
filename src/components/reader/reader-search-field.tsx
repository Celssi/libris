"use client";

import { Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import type { ReaderSearchHit } from "@/lib/reader-search";
import { copy } from "@/lib/copy";

const SEARCH_DEBOUNCE_MS = 300;

type ReaderSearchFieldProps = {
  searchBook: (query: string) => Promise<{ hits: ReaderSearchHit[]; truncated: boolean }>;
  onNavigateSearchHit: (cfi: string) => void;
};

export function ReaderSearchField({
  searchBook,
  onNavigateSearchHit,
}: ReaderSearchFieldProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<ReaderSearchHit[] | null>(null);
  const [searchTruncated, setSearchTruncated] = useState(false);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRequestIdRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchRootRef = useRef<HTMLDivElement>(null);

  const closeSearch = useCallback(() => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = null;
    searchRequestIdRef.current += 1;
    setSearchResults(null);
    setSearchTruncated(false);
    setSearchQuery("");
    searchInputRef.current?.blur();
  }, []);

  const onSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

      const trimmed = value.trim();
      if (trimmed.length < 2) {
        searchRequestIdRef.current += 1;
        setSearchResults(null);
        setSearchTruncated(false);
        return;
      }

      const requestId = ++searchRequestIdRef.current;
      searchDebounceRef.current = setTimeout(() => {
        void (async () => {
          const { hits, truncated } = await searchBook(value);
          if (requestId !== searchRequestIdRef.current) return;
          setSearchResults(hits);
          setSearchTruncated(truncated);
        })();
      }, SEARCH_DEBOUNCE_MS);
    },
    [searchBook],
  );

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, []);

  // Close the results list when the user clicks outside the field.
  useEffect(() => {
    if (searchResults === null) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && searchRootRef.current?.contains(target)) return;
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
      searchRequestIdRef.current += 1;
      setSearchResults(null);
      setSearchTruncated(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [searchResults]);

  const navigateToHit = useCallback(
    (cfi: string) => {
      onNavigateSearchHit(cfi);
      closeSearch();
    },
    [closeSearch, onNavigateSearchHit],
  );

  return (
    <div ref={searchRootRef} className="relative flex-1 md:max-w-xs md:ml-auto">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
        aria-hidden="true"
      />
      <Input
        ref={searchInputRef}
        type="search"
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            closeSearch();
          }
        }}
        placeholder={copy.reader.searchPlaceholder}
        aria-label={copy.reader.searchLabel}
        className="!h-9 !pl-9 !text-sm"
      />

      {searchResults !== null ? (
        <div
          className="absolute right-0 top-full z-30 mt-1.5 w-full min-w-64 overflow-hidden rounded-xl border border-rule bg-paper-raised shadow-raised"
          role="listbox"
          aria-label={copy.reader.searchResultsLabel}
        >
          {searchResults.length === 0 ? (
            <p className="px-3.5 py-2.5 text-sm text-ink-muted">{copy.reader.searchNoResults}</p>
          ) : (
            <ul className="max-h-72 overflow-y-auto py-1">
              {searchResults.map((hit) => (
                <li key={hit.cfi}>
                  <button
                    type="button"
                    onClick={() => navigateToHit(hit.cfi)}
                    className="block w-full px-3.5 py-2 text-left hover:bg-paper-sunk"
                  >
                    {hit.chapter ? (
                      <span className="block truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">
                        {hit.chapter}
                      </span>
                    ) : null}
                    <span className="block text-[13px] leading-snug text-ink">{hit.excerpt}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {searchTruncated ? (
            <p className="border-t border-rule px-3.5 py-1.5 text-[11px] text-ink-subtle">
              {copy.reader.searchMore}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}