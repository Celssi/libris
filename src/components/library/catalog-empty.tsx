'use client';

import { BookOpen, BookPlus, FolderSearch, RefreshCw, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { copy } from '@/lib/copy';
import { BOOK_UPLOAD_ACCEPT } from '@/lib/upload';

type CatalogEmptyProps = {
  reason: 'no-books' | 'no-matches' | 'no-progress';
  onScan: () => void;
  onUpload?: (file: File) => void;
  onClearFilters?: () => void;
  scanning?: boolean;
  uploading?: boolean;
};

export function CatalogEmpty({ reason, onScan, onUpload, onClearFilters, scanning, uploading }: CatalogEmptyProps) {
  if (reason === 'no-matches') {
    return (
      <EmptyFrame
        icon={<FolderSearch className='h-5 w-5 text-ink-muted' aria-hidden='true' />}
        title={copy.empty.noMatchesTitle}
        lead={copy.empty.noMatchesLead}
      >
        {onClearFilters ? (
          <Button variant='outline' onClick={onClearFilters} className='mt-2'>
            {copy.empty.clearFilters}
          </Button>
        ) : null}
      </EmptyFrame>
    );
  }

  if (reason === 'no-progress') {
    return (
      <EmptyFrame
        icon={<BookOpen className='h-5 w-5 text-ink-muted' aria-hidden='true' />}
        title={copy.empty.noProgressTitle}
        lead={copy.empty.noProgressLead}
      />
    );
  }

  return (
    <EmptyFrame
      icon={<BookPlus className='h-5 w-5' aria-hidden='true' />}
      iconTone='accent'
      title={copy.empty.emptyTitle}
      lead={copy.empty.emptyLead}
    >
      <div className='flex flex-wrap items-center justify-center gap-3'>
        {onUpload ? (
          <label
            className={
              scanning || uploading
                ? 'pointer-events-none inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white opacity-50'
                : 'inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white shadow-paper hover:bg-accent-hover'
            }
          >
            <Upload className='h-4 w-4' aria-hidden='true' />
            {uploading ? copy.library.uploading : copy.empty.uploadNow}
            <input
              type='file'
              accept={BOOK_UPLOAD_ACCEPT}
              className='sr-only'
              disabled={scanning || uploading}
              aria-label={copy.library.uploadAria}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) onUpload(file);
              }}
            />
          </label>
        ) : null}
        <Button onClick={onScan} disabled={scanning || uploading} variant='outline'>
          <RefreshCw className={scanning ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden='true' />
          {scanning ? copy.library.scanning : copy.empty.scanNow}
        </Button>
      </div>
    </EmptyFrame>
  );
}

function EmptyFrame({
  icon,
  iconTone = 'muted',
  title,
  lead,
  children,
}: {
  icon: React.ReactNode;
  iconTone?: 'muted' | 'accent';
  title: string;
  lead: string;
  children?: React.ReactNode;
}) {
  return (
    <div className='flex flex-col items-center gap-5 rounded-2xl border border-dashed border-rule-strong bg-paper-raised/50 px-8 py-20 text-center'>
      <div
        className={
          iconTone === 'accent'
            ? 'grid h-12 w-12 place-items-center rounded-full bg-accent-soft text-accent-ink'
            : 'grid h-12 w-12 place-items-center rounded-full bg-paper-sunk'
        }
      >
        {icon}
      </div>
      <div className='space-y-2'>
        <p className='font-display text-xl font-medium text-ink'>{title}</p>
        <p className='max-w-sm text-sm leading-relaxed text-ink-muted'>{lead}</p>
      </div>
      {children}
    </div>
  );
}
