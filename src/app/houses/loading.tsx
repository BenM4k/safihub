import { SessionNavbar } from "@/components/home/header/session-navbar";
import { HousesSearchSkeleton } from "@/components/houses/houses-search-skeleton";

export default function HousesLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 overflow-hidden">
        <HousesSearchSkeleton />
      </main>
    </div>
  );
}
