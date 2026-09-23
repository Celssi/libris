import { cn } from "@/lib/utils";

export function CatalogSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid items-start gap-x-4 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(148px,1fr))] sm:[grid-template-columns:repeat(auto-fill,minmax(168px,1fr))]">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col">
          <div className="aspect-[2/3] w-full rounded-2xl bg-paper-sunk animate-pulse-soft" />
          <div className="mt-3 space-y-2 px-0.5">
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
