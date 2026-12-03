import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  findHousesWithinRadius,
  getNeighborhoods,
  getZones,
  getZoneFees,
  getLatestExchangeRate,
  getHouseReviews,
  getHouseRatingStats,
  getMasterItems,
  getMasterFabrics,
  type NeighborhoodRecord,
  type ZoneRecord,
  type ZoneFeeRecord,
  type ExchangeRateRecord,
  type CustomerHouseDetailData,
  type HouseReviewItem,
  type HouseReviewStatsData,
  type MasterItemRecord,
  type MasterFabricRecord,
} from "@/dal";
import {
  applyCustomerHousesFilter,
  getCustomerHousesBaseData,
  getCustomerHouseProfile,
  type CustomerHousesBaseData,
  type CustomerHouseSearchFilter,
  type CustomerHousesPageData,
} from "@/services/house";
import type { Result } from "@/lib/result";
import { CACHE_TAGS } from "./cache-tags";

export async function getCachedNeighborhoods(): Promise<NeighborhoodRecord[]> {
  "use cache";
  cacheLife("coverage");
  cacheTag(CACHE_TAGS.coverageZones);
  return getNeighborhoods();
}

export async function getCachedZones(): Promise<ZoneRecord[]> {
  "use cache";
  cacheLife("coverage");
  cacheTag(CACHE_TAGS.coverageZones);
  return getZones();
}

export async function getCachedZoneFees(): Promise<ZoneFeeRecord[]> {
  "use cache";
  cacheLife("coverage");
  cacheTag(CACHE_TAGS.coverageZones);
  return getZoneFees();
}

export async function getCachedExchangeRate(
  baseCurrency: "CDF" | "USD" = "USD",
  quoteCurrency: "CDF" | "USD" = "CDF"
): Promise<ExchangeRateRecord | null> {
  "use cache";
  cacheLife("catalog");
  cacheTag(CACHE_TAGS.catalogItems);
  return getLatestExchangeRate(baseCurrency, quoteCurrency);
}

export async function getCachedMasterItems(): Promise<MasterItemRecord[]> {
  "use cache";
  cacheLife("catalog");
  cacheTag(CACHE_TAGS.catalogItems);
  return getMasterItems();
}

export async function getCachedMasterFabrics(): Promise<MasterFabricRecord[]> {
  "use cache";
  cacheLife("catalog");
  cacheTag(CACHE_TAGS.catalogItems);
  return getMasterFabrics();
}

export async function getCachedCustomerHousesBaseData(): Promise<CustomerHousesBaseData> {
  "use cache";
  cacheLife("houses");
  cacheTag(
    CACHE_TAGS.housesList,
    CACHE_TAGS.coverageZones,
    CACHE_TAGS.catalogItems
  );
  return getCustomerHousesBaseData();
}

export async function getCachedCustomerHousesData(
  filter: CustomerHouseSearchFilter = {}
): Promise<CustomerHousesPageData> {
  const hasRadiusFilter =
    typeof filter.lat === "number" &&
    Number.isFinite(filter.lat) &&
    typeof filter.lng === "number" &&
    Number.isFinite(filter.lng) &&
    typeof filter.radiusKm === "number" &&
    Number.isFinite(filter.radiusKm) &&
    filter.radiusKm > 0;

  const [baseData, nearbyRows] = await Promise.all([
    getCachedCustomerHousesBaseData(),
    hasRadiusFilter
      ? findHousesWithinRadius({
          lat: filter.lat!,
          lng: filter.lng!,
          radiusMeters: Math.round(Math.min(filter.radiusKm!, 50) * 1000),
        })
      : Promise.resolve(null),
  ]);

  return applyCustomerHousesFilter(baseData, filter, nearbyRows);
}

export async function getCachedCustomerHouseProfile(
  houseSlugOrId: string
): Promise<Result<CustomerHouseDetailData>> {
  "use cache";
  cacheLife("houses");
  cacheTag(
    CACHE_TAGS.housesList,
    CACHE_TAGS.house(houseSlugOrId),
    CACHE_TAGS.coverageZones,
    CACHE_TAGS.catalogItems
  );
  const res = await getCustomerHouseProfile(houseSlugOrId);
  if (res.ok) {
    cacheTag(
      CACHE_TAGS.house(res.value.house.id),
      CACHE_TAGS.house(res.value.house.slug)
    );
  }
  return res;
}

export async function getCachedHouseReviews(
  houseId: string,
  limit = 10
): Promise<{ reviews: HouseReviewItem[]; total: number }> {
  "use cache";
  cacheLife("reviews");
  cacheTag(CACHE_TAGS.house(houseId));
  return getHouseReviews(houseId, { limit });
}

export async function getCachedHouseRatingStats(
  houseId: string
): Promise<HouseReviewStatsData> {
  "use cache";
  cacheLife("reviews");
  cacheTag(CACHE_TAGS.house(houseId));
  return getHouseRatingStats(houseId);
}
