import { Skeleton } from "@/components/ui/skeleton";

/**
 * Server-safe shell skeleton matching PartnerShell layout while
 * PartnerScopedIntl and PartnerWorkspaceShell resolve request-time cookies/auth.
 */
export function PartnerShellFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="min-h-screen bg-background flex pb-16 lg:pb-0"
    >
      {/* Desktop sidebar skeleton */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border bg-card p-4 space-y-6">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-9 rounded-xl animate-shimmer" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-28 rounded animate-shimmer" />
            <Skeleton className="h-3 w-20 rounded animate-shimmer" />
          </div>
        </div>
        <div className="space-y-2 pt-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-9 w-full rounded-xl animate-shimmer" />
          ))}
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky top bar */}
        <div className="sticky top-0 z-30 h-14 border-b border-border bg-card px-4 sm:px-6 flex items-center justify-between gap-4">
          <Skeleton className="h-8 w-44 rounded-xl animate-shimmer" />
          <Skeleton className="h-8 w-24 rounded-full animate-shimmer" />
        </div>

        {/* Workspace content shimmer */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56 rounded-lg animate-shimmer" />
            <Skeleton className="h-4 w-80 max-w-full rounded animate-shimmer" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 rounded-2xl animate-shimmer" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-2xl animate-shimmer" />
        </main>
      </div>

      {/* Mobile bottom nav placeholder */}
      <div className="fixed bottom-0 inset-x-0 z-30 h-16 lg:hidden border-t border-border bg-card px-4 grid grid-cols-4 items-center gap-3">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-9 w-12 mx-auto rounded-xl animate-shimmer" />
        ))}
      </div>
    </div>
  );
}
