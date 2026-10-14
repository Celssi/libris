"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BookCover } from "@/components/book-cover";
import { copy } from "@/lib/copy";
import { formatPercent } from "@/lib/format";
import { stripReadingOrderPrefix } from "@/lib/title";
import type { CatalogBook } from "./types";

type ContinueHeroProps = {
  book: CatalogBook;
};

export function ContinueHero({ book }: ContinueHeroProps) {
  const title = stripReadingOrderPrefix(book.title);
  const pct = formatPercent(book.progress?.percentage ?? null);
  const bar = Math.min(100, Math.max(4, (book.progress?.percentage ?? 0) * 100));

  return (
    <Link
      href={`/book/${book.id}`}
      className="group relative flex overflow-hidden rounded-2xl border border-rule bg-paper-raised shadow-paper transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <div className="w-24 shrink-0 p-4 sm:w-32 sm:p-5">
        <BookCover
          title={title}
          author={book.author}
          bookId={book.id}
          cacheKey={book.mtimeMs}
          size="sm"
          eager
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 py-5 pr-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
          {copy.hero.kicker}
        </p>
        <div>
          <h2 className="font-display text-xl font-semibold leading-tight text-ink sm:text-2xl">
            <span className="line-clamp-2">{title}</span>
          </h2>
          <p className="mt-1.5 truncate text-sm text-ink-muted">{book.author}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex h-1.5 flex-1 overflow-hidden rounded-full bg-paper-sunk">
            <span className="h-full rounded-full bg-accent" style={{ width: `${bar}%` }} />
          </span>
          <span className="shrink-0 text-xs tabular-nums text-ink-muted">
            {pct ?? copy.book.reading}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-sm font-medium text-accent-ink">
          {copy.hero.open}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
