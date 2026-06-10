"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReaderFontFamily } from "@/lib/types";

const FONT_STEP = 10;
const FONT_MIN = 80;
const FONT_MAX = 150;

const families: Array<{ id: ReaderFontFamily; label: string }> = [
  { id: "serif", label: "Aa" },
  { id: "sans-serif", label: "Aa" },
  { id: "monospace", label: "Aa" },
];

const familyCss: Record<ReaderFontFamily, string> = {
  serif: "font-serif",
  "sans-serif": "font-sans",
  monospace: "font-mono",
};

type ReaderTypographyProps = {
  fontSize: number;
  fontFamily: ReaderFontFamily;
  onFontSizeChange: (size: number) => void;
  onFontFamilyChange: (family: ReaderFontFamily) => void;
};

export function ReaderTypography({
  fontSize,
  fontFamily,
  onFontSizeChange,
  onFontFamilyChange,
}: ReaderTypographyProps) {
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5 rounded-md border border-rule bg-paper p-0.5">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 w-7 p-0"
          aria-label="Decrease font size"
          disabled={fontSize <= FONT_MIN}
          onClick={() => onFontSizeChange(Math.max(FONT_MIN, fontSize - FONT_STEP))}
        >
          <Minus className="h-3 w-3" aria-hidden="true" />
        </Button>
        <span className="w-9 text-center text-[10px] tabular-nums">{fontSize}%</span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 w-7 p-0"
          aria-label="Increase font size"
          disabled={fontSize >= FONT_MAX}
          onClick={() => onFontSizeChange(Math.min(FONT_MAX, fontSize + FONT_STEP))}
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
        </Button>
      </div>

      <div className="flex items-center gap-0.5 rounded-md border border-rule bg-paper p-0.5">
        {families.map(({ id, label }) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={fontFamily === id ? "secondary" : "ghost"}
            className={`h-7 px-1.5 text-[11px] ${familyCss[id]}`}
            aria-label={`Font: ${id}`}
            title={id}
            onClick={() => onFontFamilyChange(id)}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}
