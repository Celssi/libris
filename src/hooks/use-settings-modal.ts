import { useCallback, useEffect, useState } from "react";
import type { CatalogSettings, FeedbackState } from "@/components/library/types";

export function useSettingsModal(
  settings: CatalogSettings | null,
  refreshSettings: () => Promise<CatalogSettings | null>,
) {
  const [open, setOpen] = useState(false);
  const [libraryDirOverride, setLibraryDirOverride] = useState<string | null>(null);
  const libraryDirInput = libraryDirOverride ?? settings?.libraryDir ?? "";
  const setLibraryDirInput = setLibraryDirOverride;
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: "idle" });
  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  type ValidateResponse =
    | { valid: true; epubCount: number; resolvedPath: string }
    | { valid: false; reason: string };

  const validate = useCallback(async (): Promise<boolean> => {
    setValidating(true);
    setFeedback({
      kind: "progress",
      title: "Validating folder...",
    });
    try {
      const response = await fetch("/api/library/settings/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ libraryDir: libraryDirInput }),
      });
      if (!response.ok) {
        throw new Error(`Validation request failed with ${response.status}`);
      }
      const data = (await response.json()) as ValidateResponse;

      if (data.valid) {
        setFeedback({
          kind: "success",
          title: "Folder looks good",
          message: `Found ${data.epubCount} EPUB ${data.epubCount === 1 ? "file" : "files"} at ${data.resolvedPath}.`,
        });
        return true;
      }
      setFeedback({
        kind: "error",
        title: "Folder not usable",
        message: data.reason,
      });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setFeedback({ kind: "error", title: "Validation failed", message });
      return false;
    } finally {
      setValidating(false);
    }
  }, [libraryDirInput]);

  const save = useCallback(async () => {
    const isValid = await validate();
    if (!isValid) return;
    setSaving(true);
    try {
      const response = await fetch("/api/library/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ libraryDir: libraryDirInput }),
      });
      if (!response.ok) {
        throw new Error(`Save failed with ${response.status}`);
      }
      await refreshSettings();
      setFeedback({
        kind: "success",
        title: "Settings saved",
        message: "Run a scan to index the new folder.",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setFeedback({ kind: "error", title: "Could not save", message });
    } finally {
      setSaving(false);
    }
  }, [libraryDirInput, validate, refreshSettings]);

  return {
    open,
    setOpen,
    libraryDirInput,
    setLibraryDirInput,
    feedback,
    validating,
    saving,
    validate,
    save,
  };
}
