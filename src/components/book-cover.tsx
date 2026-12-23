"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

type BookCoverProps = {
  title: string;
  author: string;
  bookId?: string;
  cacheKey?: string | number;
  seed?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  eager?: boolean;
};

const palettes = [
  { bg: "#3c2a1a", ink: "#f5e7cf", accent: "#c8884a" },
  { bg: "#24343b", ink: "#e3eef2", accent: "#a8c4d0" },
  { bg: "#3a2431", ink: "#f1dbdf", accent: "#c27483" },
  { bg: "#263324", ink: "#dceacd", accent: "#8ab07a" },
  { bg: "#1e2438", ink: "#dde4f4", accent: "#8a99c9" },
  { bg: "#4a2a1c", ink: "#f4dac7", accent: "#d79868" },
  { bg: "#2e2c1d", ink: "#f0ebd5", accent: "#c4b97b" },
  { bg: "#1f2b2a", ink: "#d8e7e5", accent: "#78b0a8" },
];

const sizeClasses = {
  sm: "text-[10px]",
  md: "text-xs",
  lg: "text-sm",
} as const;

const titleSize = {
  sm: "text-[11px]",
  md: "text-[13px]",
  lg: "text-base",
} as const;

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function BookCover({
  title,
  author,
  bookId,
  cacheKey,
  seed,
  className,
  size = "md",
  eager = false,
}: BookCoverProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(eager);
  const [imageFailed, setImageFailed] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const coverRequest = `${bookId ?? ""}:${cacheKey ?? ""}:${visible}`;
  const [seenCoverRequest, setSeenCoverRequest] = useState(coverRequest);
  if (coverRequest !== seenCoverRequest) {
    setSeenCoverRequest(coverRequest);
    setImageFailed(false);
  }
  const key = seed ?? `${title}::${author}`;
  const palette = palettes[hashSeed(key) % palettes.length];

  useEffect(() => {
    if (eager || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setVisible(true), 0);
      return () => window.clearTimeout(timer);
    }
    const node = rootRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, visible]);

  useEffect(() => {
    if (!bookId || !visible) {
      return;
    }

    let objectUrl: string | null = null;
    let cancelled = false;
    const path =
      cacheKey === undefined || cacheKey === null
        ? `/api/library/book/${bookId}/cover`
        : `/api/library/book/${bookId}/cover?v=${encodeURIComponent(String(cacheKey))}`;

    void apiFetch(path)
      .then(async (response) => {
        if (!response.ok) throw new Error("Cover missing");
        const blob = await response.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setCoverUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setCoverUrl(null);
          setImageFailed(true);
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [bookId, cacheKey, visible]);

  const initials =
    title
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "B";

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative flex aspect-[2/3] w-full flex-col justify-between overflow-hidden rounded-2xl p-3 shadow-[0_10px_24px_-12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]",
        "font-display",
        className,
      )}
      style={{
        backgroundColor: palette.bg,
        color: palette.ink,
        backgroundImage: `radial-gradient(circle at 30% 10%, ${palette.accent}22, transparent 55%), linear-gradient(145deg, ${palette.bg} 0%, #0000002a 100%)`,
      }}
      aria-hidden="true"
    >
      {bookId && coverUrl && !imageFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={coverUrl}
          src={coverUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
          onError={() => setImageFailed(true)}
        />
      ) : null}
      <div
        className="pointer-events-none absolute inset-y-3 left-1.5 w-px"
        style={{ backgroundColor: `${palette.accent}55` }}
      />
      <div className={cn("uppercase tracking-[0.22em] opacity-80", sizeClasses[size])}>
        {initials}
      </div>
      <div className="space-y-1">
        <p
          className={cn("font-medium leading-tight line-clamp-3", titleSize[size])}
          style={{ color: palette.ink }}
        >
          {title}
        </p>
        <p
          className={cn("uppercase tracking-wider opacity-70 line-clamp-1", sizeClasses[size])}
          style={{ color: palette.accent }}
        >
          {author}
        </p>
      </div>
    </div>
  );
}
