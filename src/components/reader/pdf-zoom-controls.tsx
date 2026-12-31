'use client';

import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { copy } from '@/lib/copy';

const ZOOM_STEP = 10;
export const PDF_ZOOM_MIN = 80;
export const PDF_ZOOM_MAX = 150;

type PdfZoomControlsProps = {
  zoom: number;
  onZoomChange: (zoom: number) => void;
};

export function PdfZoomControls({ zoom, onZoomChange }: PdfZoomControlsProps) {
  return (
    <div className='flex items-center gap-0.5 rounded-full border border-rule bg-paper p-0.5'>
      <Button
        type='button'
        size='sm'
        variant='ghost'
        className='h-8 w-8 rounded-full p-0'
        aria-label={copy.reader.zoomOut}
        disabled={zoom <= PDF_ZOOM_MIN}
        onClick={() => onZoomChange(Math.max(PDF_ZOOM_MIN, zoom - ZOOM_STEP))}
      >
        <Minus className='h-3 w-3' aria-hidden='true' />
      </Button>
      <span className='w-9 text-center text-[10px] tabular-nums'>{zoom} %</span>
      <Button
        type='button'
        size='sm'
        variant='ghost'
        className='h-8 w-8 rounded-full p-0'
        aria-label={copy.reader.zoomIn}
        disabled={zoom >= PDF_ZOOM_MAX}
        onClick={() => onZoomChange(Math.min(PDF_ZOOM_MAX, zoom + ZOOM_STEP))}
      >
        <Plus className='h-3 w-3' aria-hidden='true' />
      </Button>
    </div>
  );
}
