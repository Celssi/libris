"use client";

import { useEffect, useRef } from "react";

type InfiniteScrollSentinelProps = {
  onVisible: () => void;
  disabled?: boolean;
};

export function InfiniteScrollSentinel({ onVisible, disabled }: InfiniteScrollSentinelProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disabled) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) onVisible();
      },
      { rootMargin: "480px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [disabled, onVisible]);

  return <div ref={ref} className="h-4 w-full" aria-hidden="true" />;
}
