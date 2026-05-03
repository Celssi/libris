import { cn } from "@/lib/utils";

export function CatalogSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col overflow-hidden rounded-xl border border-rule bg-paper-raised p-5 shadow-paper"
        >
          <div className="mx-auto aspect-[2/3] w-28 rounded-md bg-paper-sunk animate-pulse-soft" />
          <div className="mt-4 space-y-2">
            <div
              className={cn(
                "h-3.5 rounded-full bg-paper-sunk animate-pulse-soft",
                i % 2 === 0 ? "w-4/5" : "w-2/3",
              )}
            />
            <div className="h-3 w-1/2 rounded-full bg-paper-sunk animate-pulse-soft" />
          </div>
          <div className="mt-4 border-t border-rule pt-3">
            <div className="h-2.5 w-24 rounded-full bg-paper-sunk animate-pulse-soft" />
          </div>
        </div>
      ))}
    </div>
  );
}
