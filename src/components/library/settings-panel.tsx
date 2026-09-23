"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CatalogSettings } from "./types";

type SettingsPanelProps = {
  settings: CatalogSettings | null;
  ref?: React.Ref<HTMLDivElement>;
};

export function SettingsPanel({ settings: _settings, ref }: SettingsPanelProps) {
  return (
    <Card ref={ref} id="settings-panel" className="scroll-mt-24">
      <CardHeader className="pr-24">
        <CardTitle className="font-display text-xl">Library</CardTitle>
        <CardDescription className="mt-1">
          EPUB files live in Cloud Storage. Scan the catalog after you add or remove books.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-ink-muted">
          Use Scan library on the catalog page to refresh titles, covers, and metadata.
        </p>
      </CardContent>
    </Card>
  );
}
