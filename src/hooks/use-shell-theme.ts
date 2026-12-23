"use client";

import { useSyncExternalStore } from "react";
import {
  applyShellTheme,
  readShellTheme,
  SHELL_THEME_EVENT,
  type ShellTheme,
} from "@/lib/shell-theme";

function subscribe(onStoreChange: () => void) {
  window.addEventListener(SHELL_THEME_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(SHELL_THEME_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getServerSnapshot(): ShellTheme {
  return "light";
}

export function useShellTheme() {
  const theme = useSyncExternalStore(subscribe, readShellTheme, getServerSnapshot);

  const setTheme = (next: ShellTheme) => {
    applyShellTheme(next);
  };

  const toggleTheme = () => {
    applyShellTheme(theme === "dark" ? "light" : "dark");
  };

  return { theme, setTheme, toggleTheme };
}
