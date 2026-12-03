import { CoverageSkeleton } from "@/components/coverage/coverage-skeleton";

export default function CoverageLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="h-20 border-b border-border bg-card" />
      <main className="flex-1 py-12 px-4 sm:px-6">
        <CoverageSkeleton />
      </main>
    </div>
  );
}
