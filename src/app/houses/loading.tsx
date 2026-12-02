import { HousesSearchSkeleton } from "@/components/houses/houses-search-skeleton";

export default function HousesLoading() {
  return (
    <div className="min-h-screen bg-background">
      <HousesSearchSkeleton />
    </div>
  );
}
