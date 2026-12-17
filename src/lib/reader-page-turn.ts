export type PageTurnDirection = "next" | "prev";

function asElement(target: EventTarget | null): Element | null {
  if (target == null || typeof target !== "object") return null;
  if (typeof Element !== "undefined" && target instanceof Element) return target;
  const maybe = target as { tagName?: unknown };
  return typeof maybe.tagName === "string" ? (target as Element) : null;
}

export function isEditableTarget(target: EventTarget | null): boolean {
  const el = asElement(target);
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (typeof HTMLElement !== "undefined" && el instanceof HTMLElement) {
    return el.isContentEditable;
  }
  const editable = el.getAttribute?.("contenteditable");
  return editable === "" || editable === "true";
}

/** Space on these targets activates the control; do not steal the key for paging. */
export function isSpaceActivationTarget(target: EventTarget | null): boolean {
  const el = asElement(target);
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === "button" || tag === "a") return true;
  return Boolean(el.closest?.('button, a, [role="button"], [role="link"], [role="listbox"]'));
}

export function isReaderChromeTarget(target: EventTarget | null): boolean {
  const el = asElement(target);
  if (!el) return false;
  return Boolean(el.closest?.("[data-reader-tools-panel], [data-radix-popper-content-wrapper]"));
}

/**
 * Pure page-turn decision from a key and focus target.
 * Escape and other keys return null. Caller handles preventDefault / modifiers / chrome.
 */
export function shouldTurnPage(key: string, target: EventTarget | null): PageTurnDirection | null {
  if (isEditableTarget(target)) return null;
  if (key === "ArrowRight" || key === " ") return "next";
  if (key === "ArrowLeft") return "prev";
  return null;
}
