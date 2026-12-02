"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Map, List } from "lucide-react";
import { SearchTopBar } from "./search-top-bar";
import { HousesListPanel } from "./houses-list-panel";
import { MapSkeleton } from "@/components/map/map-skeleton";
import { useHousesFilterState } from "./use-houses-filter-state";
import type {
  CustomerHouseSearchFilter,
  CustomerHousesPageData,
} from "@/services/house/customer-search.service";

const BukavuInteractiveMap = dynamic(
  () =>
    import("./bukavu-interactive-map").then(
      (mod) => mod.BukavuInteractiveMap
    ),
  {
    ssr: false,
    loading: () => <MapSkeleton />,
  }
);

const LocationPermissionModal = dynamic(
  () =>
    import("./location-permission-modal").then(
      (mod) => mod.LocationPermissionModal
    ),
  { ssr: false }
);

const FilterSheetDialog = dynamic(
  () => import("./filter-sheet-dialog").then((mod) => mod.FilterSheetDialog),
  { ssr: false }
);

function subscribeDesktopMedia(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getIsDesktopSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getIsDesktopServerSnapshot(): boolean {
  return false;
}

interface HousesSplitViewProps {
  initialData: CustomerHousesPageData;
  initialFilter?: CustomerHouseSearchFilter;
  initialNeighborhoodId?: string;
}

export function HousesSplitView({
  initialData,
  initialFilter,
  initialNeighborhoodId,
}: HousesSplitViewProps) {
  const t = useTranslations("customerHouses");
  const router = useRouter();
  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getIsDesktopSnapshot,
    getIsDesktopServerSnapshot
  );

  const {
    searchQuery,
    setSearchQuery,
    openNowOnly,
    handleToggleOpenNow,
    selectedService,
    handleSelectService,
    maxTurnaround,
    handleSelectTurnaround,
    maxMinOrder,
    handleSelectMaxMinOrder,
    userLocation,
    radiusKm,
    isLocationPromptOpen,
    setIsLocationPromptOpen,
    handleApplyNearbyRadius,
    handleSelectRadiusKm,
    handleClearRadiusFilter,
    currentSort,
    handleSelectSort,
    isRefetching,
    viewMode,
    setViewMode,
    hoveredHouseId,
    setHoveredHouseId,
    selectedHouseId,
    setSelectedHouseId,
    isFilterSheetOpen,
    setIsFilterSheetOpen,
    currentNeighborhoodId,
    activeNeighborhood,
    handleSelectNeighborhood,
    handleClearNeighborhood,
    handleClearFilters,
    activeFiltersCount,
    hasActiveFilters,
    filteredHouses,
  } = useHousesFilterState(initialData, initialNeighborhoodId, initialFilter);

  // CWV mandate: never download MapLibre (~1.1MB) on mobile until user explicitly opens the map
  const shouldMountMap =
    viewMode === "map" || (isDesktop && viewMode !== "list");

  const handleRequestCoverage = () => {
    const dest = currentNeighborhoodId
      ? `/coverage?neighborhoodId=${encodeURIComponent(currentNeighborhoodId)}`
      : "/coverage";
    router.push(dest);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-5rem)] bg-background overflow-hidden">
      {isLocationPromptOpen && (
        <LocationPermissionModal
          open={isLocationPromptOpen}
          onClose={() => setIsLocationPromptOpen(false)}
          onLocationResolved={handleApplyNearbyRadius}
        />
      )}

      <SearchTopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        openNowOnly={openNowOnly}
        onToggleOpenNow={handleToggleOpenNow}
        selectedService={selectedService}
        onSelectService={handleSelectService}
        availableServices={initialData.availableServices}
        activeNeighborhood={activeNeighborhood}
        onClearNeighborhood={handleClearNeighborhood}
        radiusKm={radiusKm}
        onSelectRadiusKm={handleSelectRadiusKm}
        onClearRadiusFilter={handleClearRadiusFilter}
        isRefetching={isRefetching}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onOpenAllFilters={() => setIsFilterSheetOpen(true)}
        activeFiltersCount={activeFiltersCount}
      />

      <div className="flex-1 flex overflow-hidden relative">
        <div
          className={`${
            viewMode === "list" ? "w-full" : "w-full lg:w-[58%] xl:w-[52%]"
          } flex flex-col h-full bg-background dark:bg-card/20 ${
            viewMode === "map" ? "hidden lg:flex" : "flex"
          }`}
        >
          <HousesListPanel
            houses={filteredHouses}
            currentSort={currentSort}
            onSortChange={handleSelectSort}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
            activeNeighborhood={activeNeighborhood}
            onClearNeighborhood={handleClearNeighborhood}
            hoveredHouseId={hoveredHouseId}
            onHoverHouse={setHoveredHouseId}
            onRequestCoverage={handleRequestCoverage}
            isRefetching={isRefetching}
          />
        </div>

        <div
          className={`flex-1 h-full border-l border-border ${
            viewMode === "list" ? "hidden" : "flex"
          }`}
        >
          {shouldMountMap && (
            <BukavuInteractiveMap
              houses={filteredHouses}
              hoveredHouseId={hoveredHouseId}
              onHoverHouse={setHoveredHouseId}
              selectedHouseId={selectedHouseId}
              onSelectHouse={setSelectedHouseId}
              userLocation={userLocation}
              enabled={shouldMountMap}
            />
          )}
        </div>

        <div className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === "map" ? "list" : "map"))}
            className="inline-flex items-center gap-2 min-h-11 px-5 py-2.5 rounded-full bg-foreground text-background dark:bg-primary dark:text-primary-foreground font-bold text-xs shadow-xl press cursor-pointer"
          >
            {viewMode === "map" ? (
              <>
                <List className="size-4" aria-hidden="true" />
                <span>{t("showList")}</span>
              </>
            ) : (
              <>
                <Map className="size-4" aria-hidden="true" />
                <span>{t("showMap")}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isFilterSheetOpen && (
        <FilterSheetDialog
          isOpen={isFilterSheetOpen}
          onClose={() => setIsFilterSheetOpen(false)}
          neighborhoods={initialData.neighborhoods}
          selectedNeighborhoodId={currentNeighborhoodId}
          onSelectNeighborhood={handleSelectNeighborhood}
          radiusKm={radiusKm}
          onSelectRadiusKm={handleSelectRadiusKm}
          selectedService={selectedService}
          onSelectService={handleSelectService}
          availableServices={initialData.availableServices}
          openNowOnly={openNowOnly}
          onToggleOpenNow={handleToggleOpenNow}
          maxTurnaround={maxTurnaround}
          onSelectTurnaround={handleSelectTurnaround}
          maxMinOrder={maxMinOrder}
          onSelectMaxMinOrder={handleSelectMaxMinOrder}
          onResetFilters={handleClearFilters}
        />
      )}
    </div>
  );
}
