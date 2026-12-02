import { HeroSkeleton } from "@/components/home/hero/hero-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="min-h-screen flex flex-col bg-background"
    >
      <div className="h-20 border-b border-border bg-card/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Skeleton className="h-8 w-32 rounded-lg animate-shimmer" />
        <div className="hidden md:flex items-center gap-3">
          <Skeleton className="h-8 w-20 rounded-full animate-shimmer" />
          <Skeleton className="h-8 w-24 rounded-full animate-shimmer" />
          <Skeleton className="h-8 w-28 rounded-full animate-shimmer" />
        </div>
        <Skeleton className="h-10 w-28 rounded-full animate-shimmer" />
      </div>
      <main className="flex-1 pt-24">
        <HeroSkeleton />
      </main>
    </div>
  );
}
