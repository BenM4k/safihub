import { CoverageSkeleton } from "@/components/house/coverage/coverage-skeleton";

export default function PartnerCoverageLoading() {
  return (
    <div className="space-y-8 sm:space-y-10 pb-24 sm:pb-28 max-w-6xl font-sans">
      <CoverageSkeleton />
    </div>
  );
}
