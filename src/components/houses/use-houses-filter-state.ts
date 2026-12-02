"use client";

import {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useDeferredValue,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import {
  buildHousesFilterUrl,
  type HouseSortOption,
  type HousesUrlParamsShape,
} from "@/lib/houses-query";
import type {
  CustomerHouseSearchFilter,
  CustomerHousesPageData,
} from "@/services/house/customer-search.service";
import { useHousesGeolocation } from "./use-houses-geolocation";

export { buildHousesFilterUrl, type HouseSortOption, type HousesUrlParamsShape };

export function useHousesFilterState(
  initialData: CustomerHousesPageData,
  initialNeighborhoodId?: string,
  initialFilter?: CustomerHouseSearchFilter
) {
  const router = useRouter();
  const [isRefetching, startTransition] = useTransition();

  const [searchQuery, setSearchQuery] = useState(initialFilter?.query ?? "");
  const [lastDispatchedQuery, setLastDispatchedQuery] = useState(
    initialFilter?.query ?? ""
  );
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const [currentNeighborhoodId, setCurrentNeighborhoodId] = useState<string | null>(
    initialFilter?.neighborhoodId ?? initialNeighborhoodId ?? null
  );
  const [openNowOnly, setOpenNowOnly] = useState(Boolean(initialFilter?.openNow));
  const [selectedService, setSelectedService] = useState<string | null>(
    initialFilter?.serviceSlug ?? null
  );
  const [maxTurnaround, setMaxTurnaround] = useState<number | null>(
    initialFilter?.maxTurnaround ?? null
  );
  const [maxMinOrder, setMaxMinOrder] = useState<number | null>(
    initialFilter?.maxMinOrder ?? null
  );
  const [currentSort, setCurrentSort] = useState<HouseSortOption>(
    initialFilter?.sort ?? "recommended"
  );

  // Sync local filter state when URL searchParams change (e.g. back/forward),
  // without clobbering searchQuery if the user edited the draft since the last dispatch.
  const [prevInitialFilter, setPrevInitialFilter] = useState(initialFilter);
  if (initialFilter !== prevInitialFilter) {
    setPrevInitialFilter(initialFilter);
    const nextUrlQuery = initialFilter?.query ?? "";
    if (searchQuery.trim() === lastDispatchedQuery.trim()) {
      setSearchQuery(nextUrlQuery);
      setLastDispatchedQuery(nextUrlQuery);
    }
    setCurrentNeighborhoodId(
      initialFilter?.neighborhoodId ?? initialNeighborhoodId ?? null
    );
    setOpenNowOnly(Boolean(initialFilter?.openNow));
    setSelectedService(initialFilter?.serviceSlug ?? null);
    setMaxTurnaround(initialFilter?.maxTurnaround ?? null);
    setMaxMinOrder(initialFilter?.maxMinOrder ?? null);
    setCurrentSort(initialFilter?.sort ?? "recommended");
  }

  const [viewMode, setViewMode] = useState<"split" | "list" | "map">("split");
  const [hoveredHouseId, setHoveredHouseId] = useState<string | null>(null);
  const [selectedHouseId, setSelectedHouseId] = useState<string | null>(null);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);

  const navigateWithFilters = useCallback(
    (updates: Partial<HousesUrlParamsShape>) => {
      if (typeof window === "undefined") return;
      const nextUrl = buildHousesFilterUrl(window.location.search, updates);
      startTransition(() => {
        router.replace(nextUrl, { scroll: false });
      });
    },
    [router]
  );

  const geo = useHousesGeolocation({
    initialLat: initialFilter?.lat,
    initialLng: initialFilter?.lng,
    initialRadiusKm: initialFilter?.radiusKm,
    navigateWithFilters,
  });

  // Debounce text search query synchronization to URL params
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === lastDispatchedQuery.trim()) {
      return;
    }

    const timer = window.setTimeout(() => {
      setLastDispatchedQuery(trimmed);
      navigateWithFilters({ query: trimmed || null });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchQuery, lastDispatchedQuery, navigateWithFilters]);

  const activeNeighborhood = useMemo(() => {
    if (!currentNeighborhoodId) return null;
    return (
      initialData.neighborhoods.find((n) => n.id === currentNeighborhoodId) ??
      null
    );
  }, [currentNeighborhoodId, initialData.neighborhoods]);

  const handleSelectNeighborhood = useCallback(
    (neighborhoodId: string | null) => {
      setCurrentNeighborhoodId(neighborhoodId);
      navigateWithFilters({ neighborhoodId });
    },
    [navigateWithFilters]
  );

  const handleClearNeighborhood = useCallback(() => {
    setCurrentNeighborhoodId(null);
    navigateWithFilters({ neighborhoodId: null });
  }, [navigateWithFilters]);

  const handleToggleOpenNow = useCallback(() => {
    const next = !openNowOnly;
    setOpenNowOnly(next);
    navigateWithFilters({ openNow: next });
  }, [openNowOnly, navigateWithFilters]);

  const handleSelectService = useCallback(
    (slug: string | null) => {
      setSelectedService(slug);
      navigateWithFilters({ service: slug });
    },
    [navigateWithFilters]
  );

  const handleSelectTurnaround = useCallback(
    (hours: number | null) => {
      setMaxTurnaround(hours);
      navigateWithFilters({ maxTurnaround: hours });
    },
    [navigateWithFilters]
  );

  const handleSelectMaxMinOrder = useCallback(
    (amount: number | null) => {
      setMaxMinOrder(amount);
      navigateWithFilters({ maxMinOrder: amount });
    },
    [navigateWithFilters]
  );

  const handleSelectSort = useCallback(
    (sort: HouseSortOption) => {
      setCurrentSort(sort);
      navigateWithFilters({ sort });
    },
    [navigateWithFilters]
  );

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setLastDispatchedQuery("");
    setCurrentNeighborhoodId(null);
    setOpenNowOnly(false);
    setSelectedService(null);
    setMaxTurnaround(null);
    setMaxMinOrder(null);
    setCurrentSort("recommended");
    geo.resetRadiusState();
    navigateWithFilters({
      query: null,
      neighborhoodId: null,
      service: null,
      openNow: null,
      maxTurnaround: null,
      maxMinOrder: null,
      lat: null,
      lng: null,
      radiusKm: null,
      sort: null,
    });
  }, [geo, navigateWithFilters]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (activeNeighborhood) count++;
    if (geo.radiusKm !== null) count++;
    if (openNowOnly) count++;
    if (selectedService) count++;
    if (maxTurnaround) count++;
    if (maxMinOrder) count++;
    return count;
  }, [
    activeNeighborhood,
    geo.radiusKm,
    openNowOnly,
    selectedService,
    maxTurnaround,
    maxMinOrder,
  ]);

  const hasActiveFilters = Boolean(
    activeNeighborhood ||
      geo.radiusKm !== null ||
      searchQuery.trim() ||
      openNowOnly ||
      selectedService ||
      maxTurnaround ||
      maxMinOrder
  );

  const filteredHouses = useMemo(() => {
    const serverHouses = initialData.houses;
    const q = deferredSearchQuery.toLowerCase().trim();
    const serverQuery = (initialFilter?.query ?? "").toLowerCase().trim();

    if (!q || q === serverQuery) return serverHouses;

    return serverHouses.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.neighborhoodName.toLowerCase().includes(q) ||
        h.zoneName.toLowerCase().includes(q) ||
        (h.addressNote && h.addressNote.toLowerCase().includes(q))
    );
  }, [initialData.houses, deferredSearchQuery, initialFilter?.query]);

  return {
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
    userLocation: geo.userLocation,
    radiusKm: geo.radiusKm,
    isLocationPromptOpen: geo.isLocationPromptOpen,
    setIsLocationPromptOpen: geo.setIsLocationPromptOpen,
    handleApplyNearbyRadius: geo.handleApplyNearbyRadius,
    handleSelectRadiusKm: geo.handleSelectRadiusKm,
    handleClearRadiusFilter: geo.handleClearRadiusFilter,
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
  };
}
