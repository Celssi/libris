"use client";

import { Moon, Sun, Sunset } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReaderTheme } from "@/lib/types";

const themes: Array<{ id: ReaderTheme; label: string; icon: typeof Sun }> = [
  { id: "light", label: "Light", icon: Sun },
  { id: "sepia", label: "Sepia", icon: Sunset },
  { id: "dark", label: "Dark", icon: Moon },
];

type ReaderThemeSwitcherProps = {
  current: ReaderTheme;
  onChange: (theme: ReaderTheme) => void;
};

export function ReaderThemeSwitcher({ current, onChange }: ReaderThemeSwitcherProps) {
  return (
    <div className="flex items-center gap-0.5 rounded-md border border-rule bg-paper p-0.5">
      {themes.map(({ id, label, icon: Icon }) => (
        <Button
          key={id}
          type="button"
          size="sm"
          variant={current === id ? "secondary" : "ghost"}
          className="h-7 w-7 p-0"
          aria-label={`${label} theme`}
          title={label}
          onClick={() => onChange(id)}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      ))}
    </div>
  );
}
