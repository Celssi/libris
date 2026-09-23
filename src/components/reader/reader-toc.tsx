"use client";

import type { NavItem, Rendition } from "epubjs";
import { useEffect, useMemo, useRef } from "react";
import { tocTheme } from "@/components/reader/reader-styles";
import { copy } from "@/lib/copy";
import type { ReaderTheme } from "@/lib/types";
import { cn } from "@/lib/utils";

type FlatTocItem = {
  id: string;
  href: string;
  label: string;
  depth: number;
};

function flattenToc(items: NavItem[], depth = 0): FlatTocItem[] {
  return items.flatMap((item) => [
    { id: item.id, href: item.href, label: item.label.trim(), depth },
    ...flattenToc(item.subitems ?? [], depth + 1),
  ]);
}

function stripFragment(href: string): string {
  return href.split("#")[0] ?? href;
}

function fileName(href: string): string {
  const path = stripFragment(href);
  return decodeURIComponent(path.slice(path.lastIndexOf("/") + 1));
}

function spineIndexFor(rendition: Rendition, href: string): number | null {
  const section = rendition.book.spine.get(stripFragment(href));
  if (section) return section.index;
  const name = fileName(href);
  let match: number | null = null;
  rendition.book.spine.each((item: { href: string; index: number }) => {
    if (match === null && fileName(item.href) === name) match = item.index;
  });
  return match;
}

type ReaderTocProps = {
  toc: NavItem[];
  currentSpineIndex: number | null;
  rendition: Rendition | null;
  readerTheme: ReaderTheme;
  onNavigate: (href: string) => void;
};

export function ReaderToc({
  toc,
  currentSpineIndex,
  rendition,
  readerTheme,
  onNavigate,
}: ReaderTocProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const theme = tocTheme[readerTheme];

  const items = useMemo(() => {
    const flat = flattenToc(toc);
    return flat.map((item) => ({
      ...item,
      spineIndex: rendition ? spineIndexFor(rendition, item.href) : null,
    }));
  }, [toc, rendition]);

  const activeId = useMemo(() => {
    if (currentSpineIndex === null) return null;
    let best: { id: string; spineIndex: number } | null = null;
    for (const item of items) {
      if (item.spineIndex === null || item.spineIndex > currentSpineIndex) continue;
      if (!best || item.spineIndex > best.spineIndex) {
        best = { id: item.id, spineIndex: item.spineIndex };
      }
    }
    return best?.id ?? null;
  }, [currentSpineIndex, items]);

  useEffect(() => {
    listRef.current
      ?.querySelector('[aria-current="location"]')
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeId]);

  return (
    <nav
      aria-label={copy.reader.contents}
      className="w-64 shrink-0 overflow-y-auto border-r transition-colors duration-200"
      style={{ background: theme.bg, color: theme.color, borderColor: theme.border }}
    >
      <p className="px-5 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-[0.14em] opacity-60">
        {copy.reader.contents}
      </p>
      <ol ref={listRef} className="pb-6">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={`${item.id}-${item.href}`}>
              <button
                type="button"
                onClick={() => onNavigate(item.href)}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "block w-full border-l-[3px] py-2.5 pr-4 text-left text-[13px] leading-snug transition-colors",
                  active
                    ? "border-accent font-semibold"
                    : "border-transparent opacity-80 hover:opacity-100",
                )}
                style={{
                  paddingLeft: `${1.25 + item.depth * 0.875}rem`,
                  background: active ? theme.border : undefined,
                }}
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
