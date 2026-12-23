export type ShellTheme = "light" | "dark";

export const SHELL_THEME_KEY = "libris-shell-theme";
export const SHELL_THEME_EVENT = "libris-shell-theme";

export function readShellTheme(): ShellTheme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function applyShellTheme(theme: ShellTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  try {
    localStorage.setItem(SHELL_THEME_KEY, theme);
  } catch {
    /* private mode */
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "dark" ? "#1a1612" : "#f4efe7");
  }
  window.dispatchEvent(new Event(SHELL_THEME_EVENT));
}

export const SHELL_THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${SHELL_THEME_KEY}");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-theme",t);document.documentElement.style.colorScheme=t;}}catch(e){}})();`;
