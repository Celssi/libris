"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { copy } from "@/lib/copy";
import type { CatalogSettings } from "./types";

type SettingsPanelProps = {
  settings: CatalogSettings | null;
  ref?: React.Ref<HTMLDivElement>;
};

export function SettingsPanel({ settings: _settings, ref }: SettingsPanelProps) {
  return (
    <Card ref={ref} id="settings-panel" className="scroll-mt-24">
      <CardHeader className="pr-24">
        <CardTitle className="font-display text-xl">{copy.settings.libraryTitle}</CardTitle>
        <CardDescription className="mt-1">{copy.settings.libraryLead}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-ink-muted">{copy.settings.libraryHint}</p>
      </CardContent>
    </Card>
  );
}
