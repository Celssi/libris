"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copy, fontAria } from "@/lib/copy";
import type { ReaderFontFamily } from "@/lib/types";

const FONT_STEP = 10;
const FONT_MIN = 80;
const FONT_MAX = 150;

const families: Array<{ id: ReaderFontFamily; label: string; aria: string }> = [
  { id: "serif", label: "Aa", aria: copy.typography.serif },
  { id: "sans-serif", label: "Aa", aria: copy.typography.sans },
  { id: "monospace", label: "Aa", aria: copy.typography.mono },
];

const familyCss: Record<ReaderFontFamily, string> = {
  serif: "font-serif",
  "sans-serif": "font-sans",
  monospace: "font-mono",
};

type ReaderTypographyProps = {
  fontSize: number;
  fontFamily: ReaderFontFamily;
  bionic: boolean;
  onFontSizeChange: (size: number) => void;
  onFontFamilyChange: (family: ReaderFontFamily) => void;
  onBionicChange: (enabled: boolean) => void;
};

export function ReaderTypography({
  fontSize,
  fontFamily,
  bionic,
  onFontSizeChange,
  onFontFamilyChange,
  onBionicChange,
}: ReaderTypographyProps) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <div className="flex items-center gap-0.5 rounded-full border border-rule bg-paper p-0.5">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 w-8 rounded-full p-0"
          aria-label={copy.typography.decrease}
          disabled={fontSize <= FONT_MIN}
          onClick={() => onFontSizeChange(Math.max(FONT_MIN, fontSize - FONT_STEP))}
        >
          <Minus className="h-3 w-3" aria-hidden="true" />
        </Button>
        <span className="w-9 text-center text-[10px] tabular-nums">{fontSize} %</span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 w-8 rounded-full p-0"
          aria-label={copy.typography.increase}
          disabled={fontSize >= FONT_MAX}
          onClick={() => onFontSizeChange(Math.min(FONT_MAX, fontSize + FONT_STEP))}
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
        </Button>
      </div>

      <div className="flex items-center gap-0.5 rounded-full border border-rule bg-paper p-0.5">
        {families.map(({ id, label, aria }) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={fontFamily === id ? "secondary" : "ghost"}
            className={`h-8 rounded-full px-1.5 text-[11px] ${familyCss[id]}`}
            aria-label={fontAria(aria)}
            title={aria}
            onClick={() => onFontFamilyChange(id)}
          >
            {label}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant={bionic ? "secondary" : "ghost"}
          className="h-8 rounded-full px-1.5 font-serif text-[11px]"
          aria-pressed={bionic}
          aria-label={copy.typography.bionic}
          title={copy.typography.bionic}
          onClick={() => onBionicChange(!bionic)}
        >
          <span className="font-bold">B</span>b
        </Button>
      </div>
    </div>
  );
}
