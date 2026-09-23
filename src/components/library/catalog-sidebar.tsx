"use client";

import { BookMarked, Library, LogOut, Settings as SettingsIcon, Sparkles } from "lucide-react";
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
  description: string;
}> = [
  {
    id: "catalog",
    label: "Catalog",
    icon: Library,
    description: "All indexed books",
  },
  {
    id: "continue",
    label: "Continue reading",
    icon: BookMarked,
    description: "Books with progress",
  },
  {
    id: "settings",
    label: "Settings",
    icon: SettingsIcon,
    description: "Library source",
  },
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
        "w-[280px] shrink-0 flex-col border-r border-rule bg-paper-raised/70",
        className ?? "hidden lg:flex",
      )}
    >
      <div className="flex items-center gap-3 px-6 py-6">
        <div className="grid h-9 w-9 place-items-center rounded-md bg-accent text-white shadow-paper">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="leading-tight">
          <p className="font-display text-base font-semibold tracking-tight text-ink">Libris</p>
          <p className="text-xs text-ink-muted">EPUB library</p>
        </div>
      </div>

      <nav className="px-3" aria-label="Primary">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
          Browse
        </p>
        <ul className="space-y-1">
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
                    "group flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors",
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

      <div className="mt-auto space-y-3 p-6">
        <p className="text-[11px] leading-relaxed text-ink-subtle">
          Books are stored in Cloud Storage. Scan after you add new EPUB files.
        </p>
        {onSignOut ? (
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        ) : null}
      </div>
    </aside>
  );
}
