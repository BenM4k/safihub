import "server-only";
import { and, asc, eq, gte, lte, or, sql } from "drizzle-orm";
import { db, schema } from "./db";
import {
  toBukavuDateTime,
  type BukavuDateTime,
} from "@/services/availability/bukavu-time";
import { isDateClosed, type HouseClosure } from "@/services/availability/slots";
import { filterCatalogueOutliers } from "@/services/catalog/outliers";
import { normalizeStorageUrl } from "@/lib/storage-url";
import { resolveHouseCoords } from "./house-location.dal";

export type TodayHoursStatus =
  | "open_segments"
  | "paused_or_closed"
  | "closed_today";

export interface CustomerHouseSummary {
  id: string;
  name: string;
  slug: string;
  neighborhoodId: string;
  neighborhoodName: string;
  zoneId: string;
  zoneName: string;
  addressNote: string | null;
  minimumOrderAmount: number;
  turnaroundHours: number;
  dailyCapacity: number | null;
  cutoffMinutes: number;
  isActive: boolean;
  isPaused: boolean;
  pausedUntil: Date | null;
  isOpenNow: boolean;
  todayHoursText: string;
  todayHoursStatus?: TodayHoursStatus;
  minItemPriceCdf: number;
  availableServices: Array<{
    id: string;
    slug: string;
    nameFr: string;
    nameSw: string;
  }>;
  coveredNeighborhoodIds: string[];
  rating: number | null;
  reviewCount: number;
  imageUrl: string;
  coverImageUrl?: string | null;
  logoUrl?: string | null;
  coords: { lat: number; lng: number; isApproximate?: boolean };
  estimatedDeliveryFee?: number | null;
}

export interface CustomerHouseCatalogueItem {
  houseItemId: string;
  serviceId: string;
  serviceSlug: string;
  serviceNameFr: string;
  serviceNameSw: string;
  itemId: string;
  itemNameFr: string;
  itemNameSw: string;
  itemCategory: string;
  fabricId: string;
  fabricNameFr: string;
  fabricNameSw: string;
  priceCdf: number;
  currency: "CDF" | "USD";
  isExcluded: boolean;
  exclusionNote: string | null;
}

export interface CustomerHouseDetailData {
  house: {
    id: string;
    name: string;
    slug: string;
    neighborhoodId: string;
    neighborhoodName: string;
    zoneId: string;
    zoneName: string;
    addressNote?: string | null;
    minimumOrderAmount: number;
    turnaroundHours: number;
    dailyCapacity: number | null;
    cutoffMinutes: number;
    isOpenNow: boolean;
    todayHoursText: string;
    todayHoursStatus?: TodayHoursStatus;
    coveredNeighborhoodIds: string[];
    rating: number | null;
    reviewCount: number;
    imageUrl: string;
    coverImageUrl?: string | null;
    logoUrl?: string | null;
    galleryImages?: string[] | null;
    description?: string | null;
    createdAt?: Date | null;
    isActive?: boolean;
    isPaused?: boolean;
    reviewStatus?: "draft" | "pending_review" | "approved" | "needs_changes" | "suspended" | null;
    coords?: { lat: number; lng: number; isApproximate?: boolean };
    ratingStats?: {
      reviewCount: number;
      averageRating: number | null;
      distribution: Record<string, number>;
    } | null;
  };
  services: Array<{
    id: string;
    slug: string;
    nameFr: string;
    nameSw: string;
  }>;
  items: CustomerHouseCatalogueItem[];
  exclusions: Array<{
    itemId: string | null;
    itemNameFr: string | null;
    itemNameSw?: string | null;
    fabricId: string | null;
    fabricNameFr: string | null;
    fabricNameSw?: string | null;
    note: string | null;
  }>;
  weeklyHours: Array<{
    weekday: number;
    opensAt: string;
    closesAt: string;
  }>;
}

const DEFAULT_HOUSE_IMAGE =
  "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=800&q=80";

export interface TodayHourSegment {
  opensAt: string;
  closesAt: string;
}

/**
 * Evaluates whether a laundry house is currently open and builds a human-readable
 * summary of today's opening segments, accounting for pauses, closures, and split shifts.
 */
export function evaluateTodayOpeningStatus(params: {
  isPaused: boolean;
  todaySegments: TodayHourSegment[];
  closures: HouseClosure[];
  bukavuNow: BukavuDateTime;
}): {
  isOpenNow: boolean;
  todayHoursText: string;
  todayHoursStatus: TodayHoursStatus;
} {
  if (params.isPaused || isDateClosed(params.bukavuNow.dateString, params.closures)) {
    return {
      isOpenNow: false,
      todayHoursText: "Temporairement fermé",
      todayHoursStatus: "paused_or_closed",
    };
  }

  if (params.todaySegments.length === 0) {
    return {
      isOpenNow: false,
      todayHoursText: "Fermé aujourd'hui",
      todayHoursStatus: "closed_today",
    };
  }

  const sorted = [...params.todaySegments].sort((a, b) =>
    a.opensAt.localeCompare(b.opensAt)
  );
  const todayHoursText = sorted
    .map((seg) => `${seg.opensAt.slice(0, 5)} - ${seg.closesAt.slice(0, 5)}`)
    .join(", ");

  const currentHm = params.bukavuNow.timeString;
  const isOpenNow = sorted.some((seg) => {
    const opensHm = seg.opensAt.slice(0, 5);
    const closesHm = seg.closesAt.slice(0, 5);
    return currentHm >= opensHm && currentHm < closesHm;
  });

  return { isOpenNow, todayHoursText, todayHoursStatus: "open_segments" };
}

export async function getCustomerHousesList(): Promise<CustomerHouseSummary[]> {
  const now = new Date();
  const bukavuNow = toBukavuDateTime(now);

  const approvedActiveHouseCondition = and(
    eq(schema.houses.isActive, true),
    eq(schema.houses.reviewStatus, "approved")
  );

  const [
    rawHouses,
    todayHoursRows,
    activeClosureRows,
    allCoverage,
    aggregatedHouseServices,
    ratingStatsRows,
  ] = await Promise.all([
      db
        .select({
          id: schema.houses.id,
          name: schema.houses.name,
          slug: schema.houses.slug,
          neighborhoodId: schema.houses.neighborhoodId,
          neighborhoodName: schema.neighborhoods.name,
          zoneId: schema.neighborhoods.zoneId,
          zoneName: schema.zones.name,
          addressNote: schema.houses.addressNote,
          coverImageUrl: schema.houses.coverImageUrl,
          logoUrl: schema.houses.logoUrl,
          minimumOrderAmount: schema.houses.minimumOrderAmount,
          turnaroundHours: schema.houses.turnaroundHours,
          dailyCapacity: schema.houses.dailyCapacity,
          cutoffMinutes: schema.houses.cutoffMinutes,
          isActive: schema.houses.isActive,
          isPaused: schema.houses.isPaused,
          pausedUntil: schema.houses.pausedUntil,
          houseLat: sql<number | null>`ST_Y(${schema.houses.location})`,
          houseLng: sql<number | null>`ST_X(${schema.houses.location})`,
          centroidLat: sql<number | null>`ST_Y(${schema.neighborhoods.centroid})`,
          centroidLng: sql<number | null>`ST_X(${schema.neighborhoods.centroid})`,
          locationUpdatedAt: schema.houses.locationUpdatedAt,
        })
        .from(schema.houses)
        .innerJoin(
          schema.neighborhoods,
          eq(schema.houses.neighborhoodId, schema.neighborhoods.id)
        )
        .innerJoin(schema.zones, eq(schema.neighborhoods.zoneId, schema.zones.id))
        .where(approvedActiveHouseCondition)
        .orderBy(asc(schema.houses.name)),
      db
        .select({
          houseId: schema.houseHours.houseId,
          opensAt: schema.houseHours.opensAt,
          closesAt: schema.houseHours.closesAt,
        })
        .from(schema.houseHours)
        .innerJoin(
          schema.houses,
          eq(schema.houseHours.houseId, schema.houses.id)
        )
        .where(
          and(
            approvedActiveHouseCondition,
            eq(schema.houseHours.weekday, bukavuNow.weekday)
          )
        ),
      db
        .select({
          houseId: schema.houseClosures.houseId,
          startsOn: schema.houseClosures.startsOn,
          endsOn: schema.houseClosures.endsOn,
        })
        .from(schema.houseClosures)
        .innerJoin(
          schema.houses,
          eq(schema.houseClosures.houseId, schema.houses.id)
        )
        .where(
          and(
            approvedActiveHouseCondition,
            lte(schema.houseClosures.startsOn, bukavuNow.dateString),
            gte(schema.houseClosures.endsOn, bukavuNow.dateString)
          )
        ),
      db
        .select({
          houseId: schema.houseCoverage.houseId,
          neighborhoodId: schema.houseCoverage.neighborhoodId,
        })
        .from(schema.houseCoverage)
        .innerJoin(
          schema.houses,
          eq(schema.houseCoverage.houseId, schema.houses.id)
        )
        .where(
          and(
            approvedActiveHouseCondition,
            eq(schema.houseCoverage.isActive, true)
          )
        ),
      db
        .select({
          houseId: schema.houseItems.houseId,
          serviceId: schema.services.id,
          serviceSlug: schema.services.slug,
          serviceNameFr: schema.services.nameFr,
          serviceNameSw: schema.services.nameSw,
          minPrice: sql<number>`MIN(${schema.houseItems.price})::int`,
        })
        .from(schema.houseItems)
        .innerJoin(
          schema.houses,
          eq(schema.houseItems.houseId, schema.houses.id)
        )
        .innerJoin(
          schema.services,
          eq(schema.houseItems.serviceId, schema.services.id)
        )
        .where(
          and(
            approvedActiveHouseCondition,
            eq(schema.houseItems.isActive, true)
          )
        )
        .groupBy(
          schema.houseItems.houseId,
          schema.services.id,
          schema.services.slug,
          schema.services.nameFr,
          schema.services.nameSw
        ),
      db
        .select({
          houseId: schema.houseRatingStats.houseId,
          reviewCount: schema.houseRatingStats.reviewCount,
          averageRating: schema.houseRatingStats.averageRating,
        })
        .from(schema.houseRatingStats)
        .innerJoin(
          schema.houses,
          eq(schema.houseRatingStats.houseId, schema.houses.id)
        )
        .where(approvedActiveHouseCondition),
    ]);

  if (rawHouses.length === 0) return [];

  const todayHoursByHouse = new Map<string, TodayHourSegment[]>();
  for (const hr of todayHoursRows) {
    const segments = todayHoursByHouse.get(hr.houseId) || [];
    segments.push({ opensAt: hr.opensAt, closesAt: hr.closesAt });
    todayHoursByHouse.set(hr.houseId, segments);
  }

  const closuresByHouse = new Map<string, HouseClosure[]>();
  for (const cl of activeClosureRows) {
    const list = closuresByHouse.get(cl.houseId) || [];
    list.push({ startsOn: cl.startsOn, endsOn: cl.endsOn });
    closuresByHouse.set(cl.houseId, list);
  }

  const ratingStatsByHouse = new Map<
    string,
    { reviewCount: number; averageRating: string | null }
  >();
  for (const rs of ratingStatsRows) {
    ratingStatsByHouse.set(rs.houseId, {
      reviewCount: rs.reviewCount,
      averageRating: rs.averageRating,
    });
  }

  const coverageByHouse = new Map<string, string[]>();
  for (const cov of allCoverage) {
    const list = coverageByHouse.get(cov.houseId) || [];
    list.push(cov.neighborhoodId);
    coverageByHouse.set(cov.houseId, list);
  }

  const servicesByHouse = new Map<string, Array<{ id: string; slug: string; nameFr: string; nameSw: string }>>();
  const minPriceByHouse = new Map<string, number>();

  for (const row of aggregatedHouseServices) {
    const currentMin = minPriceByHouse.get(row.houseId) ?? Infinity;
    if (row.minPrice < currentMin) {
      minPriceByHouse.set(row.houseId, row.minPrice);
    }

    const svcList = servicesByHouse.get(row.houseId) || [];
    svcList.push({
      id: row.serviceId,
      slug: row.serviceSlug,
      nameFr: row.serviceNameFr,
      nameSw: row.serviceNameSw,
    });
    servicesByHouse.set(row.houseId, svcList);
  }

  return rawHouses.map((h) => {
    const todaySegments = todayHoursByHouse.get(h.id) || [];
    const closures = closuresByHouse.get(h.id) || [];
    const { isOpenNow, todayHoursText, todayHoursStatus } =
      evaluateTodayOpeningStatus({
        isPaused: h.isPaused,
        todaySegments,
        closures,
        bukavuNow,
      });

    const stats = ratingStatsByHouse.get(h.id);
    const reviewCount = stats?.reviewCount ?? 0;
    const rating =
      reviewCount >= 3 && stats?.averageRating
        ? Number(stats.averageRating)
        : null;

    const services = servicesByHouse.get(h.id) || [];
    const minPrice = minPriceByHouse.get(h.id);
    const minItemPriceCdf = minPrice !== undefined && minPrice < Infinity ? minPrice : 2500;

    const resolvedCoords = resolveHouseCoords({
      houseLat: h.houseLat,
      houseLng: h.houseLng,
      centroidLat: h.centroidLat,
      centroidLng: h.centroidLng,
      locationUpdatedAt: h.locationUpdatedAt,
    });
    const coords = {
      lat: resolvedCoords.lat,
      lng: resolvedCoords.lng,
      isApproximate: resolvedCoords.isApproximate,
    };

    const normalizedCover = normalizeStorageUrl(h.coverImageUrl);
    const normalizedLogo = normalizeStorageUrl(h.logoUrl);
    const imageUrl = normalizedCover || DEFAULT_HOUSE_IMAGE;

    return {
      id: h.id,
      name: h.name,
      slug: h.slug,
      neighborhoodId: h.neighborhoodId,
      neighborhoodName: h.neighborhoodName,
      zoneId: h.zoneId,
      zoneName: h.zoneName,
      addressNote: h.addressNote,
      minimumOrderAmount: h.minimumOrderAmount,
      turnaroundHours: h.turnaroundHours,
      dailyCapacity: h.dailyCapacity,
      cutoffMinutes: h.cutoffMinutes,
      isActive: h.isActive,
      isPaused: h.isPaused,
      pausedUntil: h.pausedUntil,
      isOpenNow,
      todayHoursText,
      todayHoursStatus,
      minItemPriceCdf,
      availableServices: services,
      coveredNeighborhoodIds: coverageByHouse.get(h.id) || [h.neighborhoodId],
      rating,
      reviewCount,
      imageUrl,
      coverImageUrl: normalizedCover,
      logoUrl: normalizedLogo,
      coords,
    };
  });
}

export async function getCustomerHouseDetail(
  idOrSlug: string
): Promise<CustomerHouseDetailData | null> {
  const [house] = await db
    .select({
      id: schema.houses.id,
      name: schema.houses.name,
      slug: schema.houses.slug,
      neighborhoodId: schema.houses.neighborhoodId,
      neighborhoodName: schema.neighborhoods.name,
      zoneId: schema.neighborhoods.zoneId,
      zoneName: schema.zones.name,
      addressNote: schema.houses.addressNote,
      coverImageUrl: schema.houses.coverImageUrl,
      logoUrl: schema.houses.logoUrl,
      galleryImages: schema.houses.galleryImages,
      description: schema.houses.description,
      createdAt: schema.houses.createdAt,
      minimumOrderAmount: schema.houses.minimumOrderAmount,
      turnaroundHours: schema.houses.turnaroundHours,
      dailyCapacity: schema.houses.dailyCapacity,
      cutoffMinutes: schema.houses.cutoffMinutes,
      isActive: schema.houses.isActive,
      isPaused: schema.houses.isPaused,
      reviewStatus: schema.houses.reviewStatus,
      houseLat: sql<number | null>`ST_Y(${schema.houses.location})`,
      houseLng: sql<number | null>`ST_X(${schema.houses.location})`,
      centroidLat: sql<number | null>`ST_Y(${schema.neighborhoods.centroid})`,
      centroidLng: sql<number | null>`ST_X(${schema.neighborhoods.centroid})`,
      locationUpdatedAt: schema.houses.locationUpdatedAt,
    })
    .from(schema.houses)
    .innerJoin(schema.neighborhoods, eq(schema.houses.neighborhoodId, schema.neighborhoods.id))
    .innerJoin(schema.zones, eq(schema.neighborhoods.zoneId, schema.zones.id))
    .where(
      or(
        sql`${schema.houses.id}::text = ${idOrSlug}`,
        eq(schema.houses.slug, idOrSlug)
      )
    )
    .limit(1);

  if (!house || !house.isActive) return null;

  const now = new Date();
  const bukavuNow = toBukavuDateTime(now);

  const [
    weeklyHours,
    rawExclusions,
    rawHouseItems,
    [ratingStatsRow],
    detailClosures,
    detailCoverageRows,
  ] = await Promise.all([
    db
      .select({
        weekday: schema.houseHours.weekday,
        opensAt: schema.houseHours.opensAt,
        closesAt: schema.houseHours.closesAt,
      })
      .from(schema.houseHours)
      .where(eq(schema.houseHours.houseId, house.id))
      .orderBy(asc(schema.houseHours.weekday)),
    db
      .select({
        itemId: schema.houseExclusions.itemId,
        itemNameFr: schema.items.nameFr,
        itemNameSw: schema.items.nameSw,
        fabricId: schema.houseExclusions.fabricId,
        fabricNameFr: schema.fabrics.nameFr,
        fabricNameSw: schema.fabrics.nameSw,
        note: schema.houseExclusions.note,
      })
      .from(schema.houseExclusions)
      .leftJoin(schema.items, eq(schema.houseExclusions.itemId, schema.items.id))
      .leftJoin(schema.fabrics, eq(schema.houseExclusions.fabricId, schema.fabrics.id))
      .where(eq(schema.houseExclusions.houseId, house.id)),
    db
      .select({
        houseItemId: schema.houseItems.id,
        serviceId: schema.services.id,
        serviceSlug: schema.services.slug,
        serviceNameFr: schema.services.nameFr,
        serviceNameSw: schema.services.nameSw,
        serviceSort: schema.services.sortOrder,
        itemId: schema.items.id,
        itemNameFr: schema.items.nameFr,
        itemNameSw: schema.items.nameSw,
        itemCategory: schema.items.category,
        itemSort: schema.items.sortOrder,
        fabricId: schema.fabrics.id,
        fabricNameFr: schema.fabrics.nameFr,
        fabricNameSw: schema.fabrics.nameSw,
        fabricSort: schema.fabrics.sortOrder,
        price: schema.houseItems.price,
        currency: schema.houseItems.currency,
        isActive: schema.houseItems.isActive,
      })
      .from(schema.houseItems)
      .innerJoin(schema.services, eq(schema.houseItems.serviceId, schema.services.id))
      .innerJoin(schema.items, eq(schema.houseItems.itemId, schema.items.id))
      .innerJoin(schema.fabrics, eq(schema.houseItems.fabricId, schema.fabrics.id))
      .where(eq(schema.houseItems.houseId, house.id))
      .orderBy(
        asc(schema.services.sortOrder),
        asc(schema.items.sortOrder),
        asc(schema.fabrics.sortOrder)
      ),
    db
      .select()
      .from(schema.houseRatingStats)
      .where(eq(schema.houseRatingStats.houseId, house.id))
      .limit(1),
    db
      .select({
        startsOn: schema.houseClosures.startsOn,
        endsOn: schema.houseClosures.endsOn,
      })
      .from(schema.houseClosures)
      .where(
        and(
          eq(schema.houseClosures.houseId, house.id),
          lte(schema.houseClosures.startsOn, bukavuNow.dateString),
          gte(schema.houseClosures.endsOn, bukavuNow.dateString)
        )
      ),
    db
      .select({
        neighborhoodId: schema.houseCoverage.neighborhoodId,
      })
      .from(schema.houseCoverage)
      .where(
        and(
          eq(schema.houseCoverage.houseId, house.id),
          eq(schema.houseCoverage.isActive, true)
        )
      ),
  ]);

  const excludedItemIds = new Set<string>();
  const excludedFabricIds = new Set<string>();
  const exclusionNotes = new Map<string, string>();

  for (const ex of rawExclusions) {
    if (ex.itemId) {
      excludedItemIds.add(ex.itemId);
      if (ex.note) exclusionNotes.set(`item_${ex.itemId}`, ex.note);
    }
    if (ex.fabricId) {
      excludedFabricIds.add(ex.fabricId);
      if (ex.note) exclusionNotes.set(`fabric_${ex.fabricId}`, ex.note);
    }
  }

  const todaySegments = weeklyHours.filter((h) => h.weekday === bukavuNow.weekday);
  const { isOpenNow, todayHoursText, todayHoursStatus } =
    evaluateTodayOpeningStatus({
      isPaused: house.isPaused,
      todaySegments,
      closures: detailClosures,
      bukavuNow,
    });
  const coveredNeighborhoodIds =
    detailCoverageRows.length > 0
      ? detailCoverageRows.map((c) => c.neighborhoodId)
      : [house.neighborhoodId];

  const serviceMap = new Map<string, { id: string; slug: string; nameFr: string; nameSw: string }>();
  const items: CustomerHouseCatalogueItem[] = [];

  for (const r of rawHouseItems) {
    if (!r.isActive) continue;

    serviceMap.set(r.serviceId, {
      id: r.serviceId,
      slug: r.serviceSlug,
      nameFr: r.serviceNameFr,
      nameSw: r.serviceNameSw,
    });

    const isExcluded = excludedItemIds.has(r.itemId) || excludedFabricIds.has(r.fabricId);
    const note =
      exclusionNotes.get(`item_${r.itemId}`) ||
      exclusionNotes.get(`fabric_${r.fabricId}`) ||
      (isExcluded ? "Article ou tissu non pris en charge par cet établissement" : null);

    items.push({
      houseItemId: r.houseItemId,
      serviceId: r.serviceId,
      serviceSlug: r.serviceSlug,
      serviceNameFr: r.serviceNameFr,
      serviceNameSw: r.serviceNameSw,
      itemId: r.itemId,
      itemNameFr: r.itemNameFr,
      itemNameSw: r.itemNameSw,
      itemCategory: r.itemCategory || "clothing",
      fabricId: r.fabricId,
      fabricNameFr: r.fabricNameFr,
      fabricNameSw: r.fabricNameSw,
      priceCdf: r.price,
      currency: r.currency,
      isExcluded,
      exclusionNote: note,
    });
  }

  const normalizedCover = normalizeStorageUrl(house.coverImageUrl);
  const normalizedLogo = normalizeStorageUrl(house.logoUrl);
  const imageUrl = normalizedCover || DEFAULT_HOUSE_IMAGE;
  const reviewCount = ratingStatsRow?.reviewCount ?? 0;
  // Threshold: below 3 reviews, rating is null so the UI displays "Nouveau"
  const rating =
    reviewCount >= 3 && ratingStatsRow?.averageRating
      ? Number(ratingStatsRow.averageRating)
      : null;

  const defaultGallery = [
    imageUrl,
    "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1521656693074-0ef32e80a5d5?auto=format&fit=crop&w=1200&q=80",
  ];

  const galleryImages =
    house.galleryImages && Array.isArray(house.galleryImages) && house.galleryImages.length > 0
      ? house.galleryImages
      : defaultGallery;

  const { validItems } = filterCatalogueOutliers(items);
  const resolvedCoords = resolveHouseCoords({
    houseLat: house.houseLat,
    houseLng: house.houseLng,
    centroidLat: house.centroidLat,
    centroidLng: house.centroidLng,
    locationUpdatedAt: house.locationUpdatedAt,
  });

  return {
    house: {
      id: house.id,
      name: house.name,
      slug: house.slug,
      neighborhoodId: house.neighborhoodId,
      neighborhoodName: house.neighborhoodName,
      zoneId: house.zoneId,
      zoneName: house.zoneName,
      addressNote: house.addressNote,
      minimumOrderAmount: house.minimumOrderAmount,
      turnaroundHours: house.turnaroundHours,
      dailyCapacity: house.dailyCapacity,
      cutoffMinutes: house.cutoffMinutes,
      isOpenNow,
      todayHoursText,
      todayHoursStatus,
      coveredNeighborhoodIds,
      rating,
      reviewCount,
      imageUrl,
      coverImageUrl: normalizedCover,
      logoUrl: normalizedLogo,
      galleryImages,
      description: house.description ?? "Pressing artisanal & moderne à Bukavu, partenaire vérifié SafiHub.",
      createdAt: house.createdAt,
      isActive: house.isActive,
      isPaused: house.isPaused,
      reviewStatus: house.reviewStatus,
      coords: {
        lat: resolvedCoords.lat,
        lng: resolvedCoords.lng,
        isApproximate: resolvedCoords.isApproximate,
      },
      ratingStats: ratingStatsRow
        ? {
            reviewCount: ratingStatsRow.reviewCount,
            averageRating: ratingStatsRow.averageRating ? Number(ratingStatsRow.averageRating) : null,
            distribution: ratingStatsRow.distribution as Record<string, number>,
          }
        : null,
    },
    services: Array.from(serviceMap.values()),
    items: validItems,
    exclusions: rawExclusions,
    weeklyHours,
  };
}
