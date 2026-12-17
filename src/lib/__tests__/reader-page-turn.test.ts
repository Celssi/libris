import { describe, expect, it } from "vitest";
import { isEditableTarget, shouldTurnPage } from "@/lib/reader-page-turn";

function mockTarget(tagName: string, options?: { contentEditable?: boolean }): EventTarget {
  return {
    tagName,
    isContentEditable: Boolean(options?.contentEditable),
    getAttribute(name: string) {
      if (name !== "contenteditable") return null;
      return options?.contentEditable ? "true" : null;
    },
    closest() {
      return null;
    },
  } as unknown as EventTarget;
}

describe("shouldTurnPage", () => {
  it("turns next on ArrowRight and Space", () => {
    expect(shouldTurnPage("ArrowRight", null)).toBe("next");
    expect(shouldTurnPage(" ", null)).toBe("next");
  });

  it("turns prev on ArrowLeft", () => {
    expect(shouldTurnPage("ArrowLeft", null)).toBe("prev");
  });

  it("ignores Escape and other keys", () => {
    expect(shouldTurnPage("Escape", null)).toBeNull();
    expect(shouldTurnPage("Enter", null)).toBeNull();
    expect(shouldTurnPage("a", null)).toBeNull();
  });

  it("does not turn when focus is editable", () => {
    expect(shouldTurnPage("ArrowRight", mockTarget("INPUT"))).toBeNull();
    expect(shouldTurnPage("ArrowLeft", mockTarget("TEXTAREA"))).toBeNull();
    expect(shouldTurnPage(" ", mockTarget("SELECT"))).toBeNull();
    expect(shouldTurnPage("ArrowRight", mockTarget("DIV", { contentEditable: true }))).toBeNull();
  });
});

describe("isEditableTarget", () => {
  it("detects form fields and contenteditable", () => {
    expect(isEditableTarget(mockTarget("INPUT"))).toBe(true);
    expect(isEditableTarget(mockTarget("TEXTAREA"))).toBe(true);
    expect(isEditableTarget(mockTarget("SELECT"))).toBe(true);
    expect(isEditableTarget(mockTarget("DIV", { contentEditable: true }))).toBe(true);
    expect(isEditableTarget(mockTarget("DIV"))).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});
