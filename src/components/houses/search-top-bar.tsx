"use client";

import { Search, Map, List } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { SearchFilterChips } from "./search-filter-chips";

interface SearchTopBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  openNowOnly: boolean;
  onToggleOpenNow: () => void;
  selectedService: string | null;
  onSelectService: (slug: string | null) => void;
  availableServices: Array<{ slug: string; nameFr: string; nameSw: string }>;
  activeNeighborhood?: { id: string; name: string } | null;
  onClearNeighborhood?: () => void;
  radiusKm?: number | null;
  onSelectRadiusKm?: (radiusKm: number | null) => void;
  onClearRadiusFilter?: () => void;
  isRefetching?: boolean;
  viewMode: "split" | "list" | "map";
  onViewModeChange: (mode: "split" | "list" | "map") => void;
  onOpenAllFilters: () => void;
  activeFiltersCount: number;
}

export function SearchTopBar({
  searchQuery,
  onSearchChange,
  openNowOnly,
  onToggleOpenNow,
  selectedService,
  onSelectService,
  availableServices,
  activeNeighborhood,
  onClearNeighborhood,
  radiusKm,
  onSelectRadiusKm,
  onClearRadiusFilter,
  isRefetching,
  viewMode,
  onViewModeChange,
  onOpenAllFilters,
  activeFiltersCount,
}: SearchTopBarProps) {
  const t = useTranslations("customerHouses");
  const tMap = useTranslations("mapLocation");

  return (
    <div className="w-full bg-card/95 backdrop-blur-md border-b border-border px-4 sm:px-6 py-3 sticky top-0 z-30 shadow-2xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="pl-9 pr-9 rounded-full text-base sm:text-sm bg-muted/60 dark:bg-card"
            />
            {isRefetching && (
              <Spinner
                className="absolute right-3.5 top-1/2 -translate-y-1/2 size-4 text-primary"
                aria-label={tMap("refetchingHouses")}
              />
            )}
          </div>

          <SearchFilterChips
            openNowOnly={openNowOnly}
            onToggleOpenNow={onToggleOpenNow}
            selectedService={selectedService}
            onSelectService={onSelectService}
            availableServices={availableServices}
            activeNeighborhood={activeNeighborhood}
            onClearNeighborhood={onClearNeighborhood}
            radiusKm={radiusKm}
            onSelectRadiusKm={onSelectRadiusKm}
            onClearRadiusFilter={onClearRadiusFilter}
            onOpenAllFilters={onOpenAllFilters}
            activeFiltersCount={activeFiltersCount}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <div
            role="group"
            aria-label={t("viewModeGroupLabel")}
            className="inline-flex p-0.5 bg-muted border border-border rounded-full"
          >
            <button
              type="button"
              aria-pressed={viewMode === "list" || viewMode === "split"}
              onClick={() =>
                onViewModeChange(viewMode === "map" ? "split" : "list")
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full transition cursor-pointer ${
                viewMode === "list" || viewMode === "split"
                  ? "bg-card text-heading shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="size-3.5" aria-hidden="true" />
              <span>{t("viewList")}</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "map"}
              onClick={() => onViewModeChange("map")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full transition cursor-pointer ${
                viewMode === "map"
                  ? "bg-card text-heading shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Map className="size-3.5" aria-hidden="true" />
              <span>{t("viewMap")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
