import { Skeleton } from "@/components/ui/skeleton";

/**
 * Server-safe loading placeholder matching PartnerChooserMemberships (/partner).
 */
export function PartnerChooserSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="min-h-screen bg-background py-12 px-4 sm:px-6"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <Skeleton className="size-12 rounded-2xl mx-auto animate-shimmer" />
          <Skeleton className="h-7 w-64 mx-auto rounded-lg animate-shimmer" />
          <Skeleton className="h-4 w-80 max-w-full mx-auto rounded animate-shimmer" />
        </div>

        <div className="grid gap-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-5 rounded-2xl bg-card border border-border flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <Skeleton className="size-10 rounded-xl shrink-0 animate-shimmer" />
                <div className="space-y-1.5">
                  <Skeleton className="h-5 w-40 rounded animate-shimmer" />
                  <Skeleton className="h-4 w-20 rounded-full animate-shimmer" />
                </div>
              </div>
              <Skeleton className="size-4 rounded animate-shimmer" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
