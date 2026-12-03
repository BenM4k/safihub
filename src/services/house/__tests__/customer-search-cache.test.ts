import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  CustomerHouseSummary,
  NeighborhoodRecord,
  ZoneFeeRecord,
  ZoneRecord,
} from "@/dal";

const {
  mockGetCustomerHousesList,
  mockGetNeighborhoods,
  mockGetZones,
  mockGetZoneFees,
  mockFindHousesWithinRadius,
} = vi.hoisted(() => ({
  mockGetCustomerHousesList: vi.fn(),
  mockGetNeighborhoods: vi.fn(),
  mockGetZones: vi.fn(),
  mockGetZoneFees: vi.fn(),
  mockFindHousesWithinRadius: vi.fn(),
}));

vi.mock("@/dal", () => ({
  checkUserHouseAccess: vi.fn(),
  findHousesWithinRadius: mockFindHousesWithinRadius,
  getCustomerDeliveredOrdersEligibleForReview: vi.fn(),
  getCustomerHouseDetail: vi.fn(),
  getCustomerHousesList: mockGetCustomerHousesList,
  getNeighborhoods: mockGetNeighborhoods,
  getZones: mockGetZones,
  getZoneFees: mockGetZoneFees,
  getLatestExchangeRate: vi.fn(),
  getHouseReviews: vi.fn(),
  getHouseRatingStats: vi.fn(),
}));

import {
  applyCustomerHousesFilter,
  type CustomerHousesBaseData,
} from "../customer-search.service";
import { getCachedCustomerHousesData } from "@/lib/cached-data";

const zones: ZoneRecord[] = [
  { id: "zone-ibanda", name: "Ibanda", sortOrder: 1 },
  { id: "zone-kadutu", name: "Kadutu", sortOrder: 2 },
];

const neighborhoods: NeighborhoodRecord[] = [
  {
    id: "n-ndendere",
    name: "Ndendere",
    zoneId: "zone-ibanda",
    status: "served",
    pauseReason: null,
    pausedUntil: null,
    sortOrder: 1,
  },
  {
    id: "n-nyalukemba",
    name: "Nyalukemba",
    zoneId: "zone-ibanda",
    status: "served",
    pauseReason: null,
    pausedUntil: null,
    sortOrder: 2,
  },
];

const zoneFees: ZoneFeeRecord[] = [
  {
    id: "fee-1",
    customerZoneId: "zone-ibanda",
    houseZoneId: "zone-ibanda",
    deliveryFee: 3000,
    currency: "CDF",
    distanceLevel: 1,
    updatedAt: null,
  },
  {
    id: "fee-2",
    customerZoneId: "zone-ibanda",
    houseZoneId: "zone-kadutu",
    deliveryFee: 5000,
    currency: "CDF",
    distanceLevel: 2,
    updatedAt: null,
  },
];

function makeHouse(
  overrides: Partial<CustomerHouseSummary>
): CustomerHouseSummary {
  return {
    id: "house-1",
    name: "Pressing Etoile",
    slug: "pressing-etoile",
    neighborhoodId: "n-ndendere",
    neighborhoodName: "Ndendere",
    zoneId: "zone-ibanda",
    zoneName: "Ibanda",
    addressNote: "Avenue Patrice Lumumba",
    minimumOrderAmount: 10000,
    turnaroundHours: 24,
    dailyCapacity: 50,
    cutoffMinutes: 900,
    isActive: true,
    isPaused: false,
    pausedUntil: null,
    isOpenNow: true,
    todayHoursText: "08:00 - 18:00",
    minItemPriceCdf: 2000,
    availableServices: [
      {
        id: "srv-1",
        slug: "wash-fold",
        nameFr: "Lavage & Pliage",
        nameSw: "Kuosha na Kukunja",
      },
    ],
    coveredNeighborhoodIds: ["n-ndendere", "n-nyalukemba"],
    rating: 4.9,
    reviewCount: 12,
    imageUrl: "/images/house-1.jpg",
    coords: { lat: -2.5, lng: 28.86 },
    ...overrides,
  };
}

const baseData: CustomerHousesBaseData = {
  houses: [
    makeHouse({
      id: "house-1",
      name: "Pressing Etoile",
      slug: "pressing-etoile",
      isOpenNow: true,
      turnaroundHours: 24,
      minItemPriceCdf: 2500,
      minimumOrderAmount: 10000,
      rating: 4.8,
    }),
    makeHouse({
      id: "house-2",
      name: "Clean Kadutu",
      slug: "clean-kadutu",
      zoneId: "zone-kadutu",
      zoneName: "Kadutu",
      neighborhoodId: "n-nyalukemba",
      neighborhoodName: "Nyalukemba",
      isOpenNow: false,
      turnaroundHours: 12,
      minItemPriceCdf: 1500,
      minimumOrderAmount: 5000,
      rating: 4.95,
      coveredNeighborhoodIds: ["n-ndendere"],
      availableServices: [
        {
          id: "srv-2",
          slug: "dry-clean",
          nameFr: "Nettoyage à sec",
          nameSw: "Kusafisha kwa ukavu",
        },
      ],
    }),
  ],
  neighborhoods,
  zones,
  zoneFees,
};

describe("Customer houses base cache + in-memory filtering", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCustomerHousesList.mockResolvedValue(baseData.houses);
    mockGetNeighborhoods.mockResolvedValue(baseData.neighborhoods);
    mockGetZones.mockResolvedValue(baseData.zones);
    mockGetZoneFees.mockResolvedValue(baseData.zoneFees);
  });

  it("filters by neighborhood coverage, attaches estimatedDeliveryFee, and filters by query/service/openNow", () => {
    const byNeighborhood = applyCustomerHousesFilter(baseData, {
      neighborhoodId: "n-ndendere",
    });
    expect(byNeighborhood.houses).toHaveLength(2);
    expect(byNeighborhood.houses[0].estimatedDeliveryFee).toBe(3000);
    expect(byNeighborhood.houses[1].estimatedDeliveryFee).toBe(5000);

    const openOnly = applyCustomerHousesFilter(baseData, {
      neighborhoodId: "n-nyalukemba",
      openNow: true,
      serviceSlug: "wash-fold",
      query: "etoile",
    });
    expect(openOnly.houses.map((h) => h.id)).toEqual(["house-1"]);
  });

  it("sorts by turnaround, price, rating, and PostGIS nearby distance", () => {
    const byPrice = applyCustomerHousesFilter(baseData, { sort: "price" });
    expect(byPrice.houses.map((h) => h.id)).toEqual(["house-2", "house-1"]);

    const byTurnaround = applyCustomerHousesFilter(baseData, {
      sort: "turnaround",
    });
    expect(byTurnaround.houses.map((h) => h.id)).toEqual([
      "house-2",
      "house-1",
    ]);

    const nearby = applyCustomerHousesFilter(baseData, {}, [
      { houseId: "house-2", distanceMeters: 400 },
    ]);
    expect(nearby.houses.map((h) => h.id)).toEqual(["house-2"]);
  });

  it("getCachedCustomerHousesData skips PostGIS radius lookup when no lat/lng/radiusKm is supplied", async () => {
    const res = await getCachedCustomerHousesData({ query: "kadutu" });
    expect(mockFindHousesWithinRadius).not.toHaveBeenCalled();
    expect(res.houses.map((h) => h.id)).toEqual(["house-2"]);
    expect(res.availableServices).toHaveLength(2);
  });

  it("getCachedCustomerHousesData queries PostGIS only when valid radius coordinates are supplied", async () => {
    mockFindHousesWithinRadius.mockResolvedValueOnce([
      { houseId: "house-1", distanceMeters: 350 },
    ]);

    const res = await getCachedCustomerHousesData({
      lat: -2.5,
      lng: 28.86,
      radiusKm: 3,
    });
    expect(mockFindHousesWithinRadius).toHaveBeenCalledWith({
      lat: -2.5,
      lng: 28.86,
      radiusMeters: 3000,
    });
    expect(res.houses.map((h) => h.id)).toEqual(["house-1"]);
  });
});
