"use client";

import { BookMarked, Library, LogOut, Settings } from "lucide-react";
import Image from "next/image";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";
import type { NavSection } from "./types";

type CatalogSidebarProps = {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
  totalBooks: number;
  continueCount: number;
  onSignOut?: () => void;
  className?: string;
};

const navItems: Array<{
  id: NavSection;
  label: string;
  icon: typeof Library;
}> = [
  { id: "catalog", label: copy.nav.catalog, icon: Library },
  { id: "continue", label: copy.nav.continue, icon: BookMarked },
  { id: "settings", label: copy.nav.settings, icon: Settings },
];

export function CatalogSidebar({
  active,
  onNavigate,
  totalBooks,
  continueCount,
  onSignOut,
  className,
}: CatalogSidebarProps) {
  return (
    <aside
      className={cn(
        "w-[260px] shrink-0 flex-col border-r border-rule bg-paper-raised/60",
        className ?? "hidden lg:flex",
      )}
    >
      <div className="flex items-center gap-3 px-6 py-8">
        <Image
          src="/icons/icon-192.png"
          alt=""
          width={40}
          height={40}
          className="h-10 w-10 rounded-2xl shadow-paper"
        />
        <div className="leading-tight">
          <p className="font-display text-lg font-semibold tracking-tight text-ink">
            {copy.brand.name}
          </p>
          <p className="text-xs text-ink-muted">{copy.brand.tagline}</p>
        </div>
      </div>

      <nav className="px-4" aria-label={copy.nav.primary}>
        <ul className="space-y-1.5">
          {navItems.map((item) => {
            const isActive = active === item.id;
            const Icon = item.icon;
            const count =
              item.id === "catalog" ? totalBooks : item.id === "continue" ? continueCount : null;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition-colors",
                    isActive
                      ? "bg-accent-soft text-accent-ink"
                      : "text-ink-soft hover:bg-paper-sunk hover:text-ink",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-accent" : "text-ink-subtle group-hover:text-ink-soft",
                    )}
                    aria-hidden="true"
                  />
                  <span className="flex-1 truncate font-medium">{item.label}</span>
                  {count !== null ? (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                        isActive
                          ? "bg-paper-raised text-accent-ink"
                          : "bg-paper-sunk text-ink-muted",
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto space-y-4 p-6">
        <p className="text-[11px] leading-relaxed text-ink-subtle">{copy.nav.sidebarNote}</p>
        {onSignOut ? (
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {copy.auth.signOut}
          </button>
        ) : null}
      </div>
    </aside>
  );
}
