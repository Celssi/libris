import { cn } from "@/lib/utils";

export function CatalogSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid w-full items-start gap-x-3 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(min(100%,128px),1fr))] sm:gap-x-4 sm:gap-y-8 sm:[grid-template-columns:repeat(auto-fill,minmax(140px,1fr))] xl:[grid-template-columns:repeat(auto-fill,minmax(152px,1fr))]">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col">
          <div className="aspect-[2/3] w-full rounded-2xl bg-paper-sunk animate-pulse-soft" />
          <div className="mt-4 space-y-2.5 px-0.5">
            <div
              className={cn(
                "h-3.5 rounded-full bg-paper-sunk animate-pulse-soft",
                i % 2 === 0 ? "w-4/5" : "w-2/3",
              )}
            />
            <div className="h-3 w-1/2 rounded-full bg-paper-sunk animate-pulse-soft" />
          </div>
        </div>
      ))}
    </div>
  );
}
