"use client";

import { BookMarked, Library, Settings as SettingsIcon } from "lucide-react";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";
import type { NavSection } from "./types";

type MobileTabBarProps = {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
  continueCount: number;
};

const tabs: Array<{
  id: NavSection;
  label: string;
  icon: typeof Library;
}> = [
  { id: "catalog", label: copy.nav.catalog, icon: Library },
  { id: "continue", label: copy.nav.continue, icon: BookMarked },
  { id: "settings", label: copy.nav.settings, icon: SettingsIcon },
];

export function MobileTabBar({ active, onNavigate, continueCount }: MobileTabBarProps) {
  return (
    <nav
      aria-label={copy.nav.primary}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-paper-raised/92 backdrop-blur-xl lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-3">
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          const Icon = tab.icon;
          return (
            <li key={tab.id}>
              <button
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                  isActive ? "text-accent-ink" : "text-ink-muted",
                )}
              >
                <Icon className={cn("h-5 w-5", isActive ? "text-accent" : "text-ink-subtle")} />
                <span>{tab.label}</span>
                {tab.id === "continue" && continueCount > 0 ? (
                  <span className="absolute right-[calc(50%-1.75rem)] top-1.5 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] font-semibold leading-4 text-white">
                    {continueCount}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
