"use client";

import { forwardRef } from "react";
import { FolderCheck, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusMessage } from "@/components/ui/status-message";
import type { CatalogSettings, FeedbackState } from "./types";

type SettingsPanelProps = {
  settings: CatalogSettings | null;
  libraryDirInput: string;
  onLibraryDirChange: (value: string) => void;
  onValidate: () => void;
  onSave: () => void;
  feedback: FeedbackState;
  validating: boolean;
  saving: boolean;
};

export const SettingsPanel = forwardRef<HTMLDivElement, SettingsPanelProps>(
  function SettingsPanel(
    {
      settings,
      libraryDirInput,
      onLibraryDirChange,
      onValidate,
      onSave,
      feedback,
      validating,
      saving,
    },
    ref,
  ) {
    const lastUpdated = settings?.updatedAt
      ? new Date(settings.updatedAt.replace(" ", "T") + "Z").toLocaleString()
      : null;

    return (
      <Card ref={ref} id="settings-panel" className="scroll-mt-24">
        <CardHeader className="pr-24">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="font-display text-xl">Library source</CardTitle>
              <CardDescription className="mt-1">
                Choose the folder scanned for EPUB files. Changes apply on the next scan.
              </CardDescription>
            </div>
            {settings?.libraryDir ? (
              <div className="rounded-md border border-rule bg-paper-sunk/60 px-3 py-1.5 text-[11px] text-ink-muted">
                <span className="uppercase tracking-wider text-ink-subtle">Active</span>
                <span className="ml-2 font-mono text-ink-soft">{settings.libraryDir}</span>
              </div>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <div className="space-y-1.5">
              <label
                htmlFor="library-dir"
                className="text-xs font-semibold uppercase tracking-wider text-ink-subtle"
              >
                Folder path
              </label>
              <Input
                id="library-dir"
                value={libraryDirInput}
                onChange={(event) => onLibraryDirChange(event.target.value)}
                placeholder="/Users/you/Books"
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                className="font-mono"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={onValidate}
                variant="outline"
                disabled={validating || saving}
                className="w-full sm:w-auto"
              >
                <FolderCheck className="h-4 w-4" aria-hidden="true" />
                {validating ? "Checking..." : "Validate"}
              </Button>
            </div>
            <div className="flex items-end">
              <Button
                onClick={onSave}
                disabled={validating || saving}
                className="w-full sm:w-auto"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>

          {feedback.kind !== "idle" ? (
            <StatusMessage
              tone={
                feedback.kind === "success"
                  ? "success"
                  : feedback.kind === "error"
                    ? "danger"
                    : feedback.kind === "progress"
                      ? "progress"
                      : "info"
              }
              title={feedback.title}
            >
              {feedback.message}
            </StatusMessage>
          ) : (
            <p className="pt-4 text-xs text-ink-muted">
              Tip: validate first to confirm the folder is readable and contains EPUBs.{" "}
              {lastUpdated ? (
                <span className="text-ink-subtle">Last updated {lastUpdated}.</span>
              ) : null}
            </p>
          )}
        </CardContent>
      </Card>
    );
  },
);
