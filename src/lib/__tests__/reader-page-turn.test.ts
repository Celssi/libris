/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from "vitest";

import { isEditableTarget, shouldTurnPage } from "../reader-page-turn";

function fakeTarget(tagName?: string, isContentEditable?: boolean) {
  if (isContentEditable === undefined && tagName === undefined) return null;
  return { tagName, isContentEditable };
}

describe("shouldTurnPage", () => {
  it("turns next on ArrowRight", () => {
    expect(shouldTurnPage("ArrowRight", fakeTarget("DIV"))).toBe("next");
  });

  it("turns next on Space", () => {
    expect(shouldTurnPage(" ", fakeTarget("DIV"))).toBe("next");
  });

  it("turns prev on ArrowLeft", () => {
    expect(shouldTurnPage("ArrowLeft", fakeTarget("DIV"))).toBe("prev");
  });

  it("does not turn for other keys", () => {
    expect(shouldTurnPage("Enter", fakeTarget("DIV"))).toBeNull();
    expect(shouldTurnPage("Escape", fakeTarget("DIV"))).toBeNull();
    expect(shouldTurnPage("a", fakeTarget("DIV"))).toBeNull();
  });

  it("does not turn inside an input", () => {
    expect(shouldTurnPage("ArrowRight", fakeTarget("INPUT"))).toBeNull();
    expect(shouldTurnPage(" ", fakeTarget("INPUT"))).toBeNull();
  });

  it("does not turn inside a textarea", () => {
    expect(shouldTurnPage("ArrowLeft", fakeTarget("TEXTAREA"))).toBeNull();
  });

  it("does not turn inside a select", () => {
    expect(shouldTurnPage("ArrowRight", fakeTarget("SELECT"))).toBeNull();
  });

  it("does not turn inside a contenteditable element", () => {
    expect(shouldTurnPage("ArrowRight", fakeTarget("DIV", true))).toBeNull();
    expect(shouldTurnPage(" ", fakeTarget("DIV", true))).toBeNull();
  });
});

describe("isEditableTarget", () => {
  it("recognizes form fields case-insensitively", () => {
    expect(isEditableTarget({ tagName: "input" })).toBe(true);
    expect(isEditableTarget({ tagName: "TEXTAREA" })).toBe(true);
    expect(isEditableTarget({ tagName: "select" })).toBe(true);
  });

  it("recognizes contenteditable", () => {
    expect(isEditableTarget({ tagName: "DIV", isContentEditable: true })).toBe(true);
  });

  it("does not flag regular elements", () => {
    expect(isEditableTarget({ tagName: "DIV" })).toBe(false);
    expect(isEditableTarget({ tagName: "BUTTON" })).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(undefined)).toBe(false);
    expect(isEditableTarget("div")).toBe(false);
  });
});

describe("real DOM targets", () => {
  it("detects editable form fields rendered in the document", () => {
    const input = document.createElement("input");
    const button = document.createElement("button");
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");

    expect(isEditableTarget(input)).toBe(true);
    expect(isEditableTarget(button)).toBe(false);
    expect(isEditableTarget(editable)).toBe(true);
  });

  it("keeps keyboard navigation on non-editable focus targets", () => {
    const button = document.createElement("button");
    expect(shouldTurnPage(" ", button)).toBe("next");
    expect(shouldTurnPage("ArrowLeft", button)).toBe("prev");
  });
});
