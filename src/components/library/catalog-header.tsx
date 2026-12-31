'use client';

import { RefreshCw, Search, Upload } from 'lucide-react';
import { ShellThemeToggle } from '@/components/shell-theme-toggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { copy } from '@/lib/copy';
import { BOOK_UPLOAD_ACCEPT } from '@/lib/upload';
import { cn } from '@/lib/utils';

type CatalogHeaderProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onScan: () => void;
  onUpload: (file: File) => void;
  scanning: boolean;
  uploading: boolean;
  showCatalogTools?: boolean;
};

export function CatalogHeader({
  search,
  onSearchChange,
  onScan,
  onUpload,
  scanning,
  uploading,
  showCatalogTools = true,
}: CatalogHeaderProps) {
  const busy = scanning || uploading;

  return (
    <div className='sticky top-0 z-20 border-b border-rule/80 bg-paper/80 px-5 py-5 backdrop-blur-xl md:px-10 md:py-6'>
      <div className='mx-auto flex w-full items-center gap-3 md:gap-4'>
        {showCatalogTools ? (
          <div className='relative flex-1'>
            <Search
              className='pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle'
              aria-hidden='true'
            />
            <Input
              type='search'
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={copy.library.searchPlaceholder}
              aria-label={copy.library.searchLabel}
              className='!h-11 !rounded-full !pl-10'
            />
          </div>
        ) : (
          <p className='min-w-0 flex-1 truncate font-display text-xl font-semibold tracking-tight text-ink'>
            {copy.settings.title}
          </p>
        )}

        <ShellThemeToggle />

        {showCatalogTools ? (
          <>
            <label
              className={cn(
                'hidden h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-rule-strong bg-paper-raised px-4 text-sm font-medium text-ink-soft hover:border-accent/60 hover:text-ink sm:inline-flex',
                busy && 'pointer-events-none opacity-50',
              )}
            >
              <Upload className='h-4 w-4' aria-hidden='true' />
              {uploading ? copy.library.uploading : copy.library.upload}
              <input
                type='file'
                accept={BOOK_UPLOAD_ACCEPT}
                className='sr-only'
                disabled={busy}
                aria-label={copy.library.uploadAria}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) onUpload(file);
                }}
              />
            </label>

            <label
              className={cn(
                'inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-rule-strong bg-paper-raised text-ink-soft hover:border-accent/60 hover:text-ink sm:hidden',
                busy && 'pointer-events-none opacity-50',
              )}
              aria-label={copy.library.uploadAria}
            >
              <Upload className='h-4 w-4' aria-hidden='true' />
              <input
                type='file'
                accept={BOOK_UPLOAD_ACCEPT}
                className='sr-only'
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) onUpload(file);
                }}
              />
            </label>

            <Button
              onClick={onScan}
              disabled={busy}
              aria-label={copy.library.scanAria}
              className='hidden sm:inline-flex'
            >
              <RefreshCw className={cn('h-4 w-4', scanning && 'animate-spin')} aria-hidden='true' />
              {scanning ? copy.library.scanning : copy.library.scan}
            </Button>

            <Button
              onClick={onScan}
              disabled={busy}
              size='icon'
              aria-label={copy.library.scanAria}
              className='h-11 w-11 sm:hidden'
            >
              <RefreshCw className={cn('h-4 w-4', scanning && 'animate-spin')} aria-hidden='true' />
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
