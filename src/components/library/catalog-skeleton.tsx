import { cn } from '@/lib/utils';
import type { ViewMode } from './types';

const SKELETON_SLOTS = [
  'alpha',
  'bravo',
  'charlie',
  'delta',
  'echo',
  'foxtrot',
  'golf',
  'hotel',
  'india',
  'juliet',
  'kilo',
  'lima',
  'mike',
  'november',
  'oscar',
  'papa',
] as const;

function skeletonSlots(count: number) {
  return SKELETON_SLOTS.slice(0, count).map((slot, order) => ({ slot, wide: order % 2 === 0 }));
}

export function CatalogSkeleton({ count = 8, view = 'grid' }: { count?: number; view?: ViewMode }) {
  const slots = skeletonSlots(count);

  if (view === 'list') {
    return (
      <div className='overflow-hidden rounded-xl border border-rule bg-paper-raised'>
        {slots.map(({ slot, wide }) => (
          <div key={slot} className='flex items-center gap-3 border-b border-rule px-3 py-2.5 last:border-b-0'>
            <div className='h-4 w-4 rounded bg-paper-sunk animate-pulse-soft' />
            <div className='min-w-0 flex-1 space-y-1.5'>
              <div className={cn('h-3.5 rounded-full bg-paper-sunk animate-pulse-soft', wide ? 'w-2/3' : 'w-1/2')} />
              <div className='h-3 w-1/3 rounded-full bg-paper-sunk animate-pulse-soft' />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className='grid w-full items-start gap-x-3 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(min(100%,128px),1fr))] sm:gap-x-4 sm:gap-y-8 sm:[grid-template-columns:repeat(auto-fill,minmax(140px,1fr))] xl:[grid-template-columns:repeat(auto-fill,minmax(152px,1fr))]'>
      {slots.map(({ slot, wide }) => (
        <div key={slot} className='flex flex-col'>
          <div className='aspect-[2/3] w-full rounded-2xl bg-paper-sunk animate-pulse-soft' />
          <div className='mt-4 space-y-2.5 px-0.5'>
            <div className={cn('h-3.5 rounded-full bg-paper-sunk animate-pulse-soft', wide ? 'w-4/5' : 'w-2/3')} />
            <div className='h-3 w-1/2 rounded-full bg-paper-sunk animate-pulse-soft' />
          </div>
        </div>
      ))}
    </div>
  );
}
