"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShellTheme } from "@/hooks/use-shell-theme";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";

type ShellThemeToggleProps = {
  labeled?: boolean;
  className?: string;
};

export function ShellThemeToggle({ labeled = false, className }: ShellThemeToggleProps) {
  const { theme, toggleTheme } = useShellTheme();
  const nextLabel = theme === "dark" ? copy.theme.toggleToLight : copy.theme.toggleToDark;
  const Icon = theme === "dark" ? Sun : Moon;
  const currentLabel = theme === "dark" ? copy.theme.dark : copy.theme.light;

  return (
    <Button
      type="button"
      variant="outline"
      size={labeled ? "default" : "icon"}
      onClick={toggleTheme}
      aria-label={nextLabel}
      title={nextLabel}
      className={cn(labeled ? undefined : "h-11 w-11", className)}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {labeled ? currentLabel : null}
    </Button>
  );
}
