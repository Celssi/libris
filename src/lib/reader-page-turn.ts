export type PageTurnDirection = "next" | "prev";

export type PageTurnTarget = {
  tagName?: string;
  isContentEditable?: boolean;
  getAttribute?: (name: string) => string | null;
};

const PAGE_TURN_KEYS: Record<string, PageTurnDirection> = {
  ArrowRight: "next",
  ArrowLeft: "prev",
  " ": "next",
};

export function shouldTurnPage(key: string, target?: PageTurnTarget | null): PageTurnDirection | null {
  const direction = PAGE_TURN_KEYS[key];
  if (!direction) return null;
  if (isEditableTarget(target)) return null;
  return direction;
}

export function isEditableTarget(target: unknown): boolean {
  if (typeof target !== "object" || target === null) return false;
  const element = target as PageTurnTarget;
  if (element.isContentEditable === true) return true;
  // Fallback for environments (or detached nodes) where isContentEditable
  // is not computed, e.g. jsdom.
  const contentEditable = element.getAttribute?.("contenteditable");
  if (contentEditable !== null && contentEditable !== undefined && contentEditable !== "false") {
    return true;
  }
  const tagName = element.tagName;
  if (typeof tagName !== "string") return false;
  const normalized = tagName.toUpperCase();
  return normalized === "INPUT" || normalized === "TEXTAREA" || normalized === "SELECT";
}