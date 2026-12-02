import { z } from "zod";
import {
  latLngSchema,
  NEARBY_RADIUS_OPTIONS_KM,
  type NearbyRadiusKm,
} from "@/lib/validations/location";
import type { CustomerHouseSearchFilter } from "@/services/house/customer-search.service";

export type HouseSortOption = "recommended" | "turnaround" | "price" | "rating";

export interface HousesUrlParamsShape {
  query?: string | null;
  neighborhoodId?: string | null;
  service?: string | null;
  openNow?: boolean | null;
  maxTurnaround?: number | null;
  maxMinOrder?: number | null;
  lat?: number | null;
  lng?: number | null;
  radiusKm?: number | null;
  sort?: HouseSortOption | null;
}

const uuidSchema = z.string().uuid();
const slugSchema = z.string().regex(/^[a-z0-9-]{1,64}$/);
const ALLOWED_SORTS = new Set<HouseSortOption>([
  "recommended",
  "turnaround",
  "price",
  "rating",
]);

function getFirstParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return undefined;
}

function parseBoundedInt(
  raw: string | undefined,
  min: number,
  max: number
): number | undefined {
  if (!raw) return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num)) return undefined;
  const rounded = Math.trunc(num);
  if (rounded < min || rounded > max) return undefined;
  return rounded;
}

function parseFiniteNumber(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const num = Number(raw);
  return Number.isFinite(num) ? num : undefined;
}

/**
 * Parses and normalizes `/houses` URL search params into a bounded, cache-safe
 * `CustomerHouseSearchFilter` so arbitrary strings cannot fragment `"use cache"` keys.
 */
export function parseHousesSearchParams(
  params: Record<string, string | string[] | undefined>
): CustomerHouseSearchFilter {
  const rawQuery = getFirstParam(params.query)?.trim();
  const query =
    rawQuery && rawQuery.length > 0 ? rawQuery.slice(0, 80) : undefined;

  const rawNeighborhood = getFirstParam(params.neighborhoodId)?.trim();
  const neighborhoodId =
    rawNeighborhood && uuidSchema.safeParse(rawNeighborhood).success
      ? rawNeighborhood
      : undefined;

  const rawService = getFirstParam(params.service)?.trim().toLowerCase();
  const serviceSlug =
    rawService && slugSchema.safeParse(rawService).success
      ? rawService
      : undefined;

  const openNow = getFirstParam(params.openNow) === "1" ? true : undefined;
  const maxTurnaround = parseBoundedInt(
    getFirstParam(params.maxTurnaround),
    1,
    168
  );
  const maxMinOrder = parseBoundedInt(
    getFirstParam(params.maxMinOrder),
    0,
    1_000_000
  );

  const rawLat = parseFiniteNumber(getFirstParam(params.lat));
  const rawLng = parseFiniteNumber(getFirstParam(params.lng));
  const rawRadiusKm = parseFiniteNumber(getFirstParam(params.radiusKm));

  let lat: number | undefined;
  let lng: number | undefined;
  let radiusKm: number | undefined;

  if (
    rawLat !== undefined &&
    rawLng !== undefined &&
    rawRadiusKm !== undefined
  ) {
    const parsedCoords = latLngSchema.safeParse({ lat: rawLat, lng: rawLng });
    const isSupportedRadius = NEARBY_RADIUS_OPTIONS_KM.includes(
      rawRadiusKm as NearbyRadiusKm
    );
    if (parsedCoords.success && isSupportedRadius) {
      lat = Number(rawLat.toFixed(3));
      lng = Number(rawLng.toFixed(3));
      radiusKm = rawRadiusKm;
    }
  }

  const rawSort = getFirstParam(params.sort) as HouseSortOption | undefined;
  const sort = rawSort && ALLOWED_SORTS.has(rawSort) ? rawSort : undefined;

  return {
    query,
    neighborhoodId,
    serviceSlug,
    openNow,
    maxTurnaround,
    maxMinOrder,
    lat,
    lng,
    radiusKm,
    sort,
  };
}

/**
 * Builds a canonical `/houses` URL from an existing query string and partial updates.
 */
export function buildHousesFilterUrl(
  baseQueryString: string,
  updates: Partial<HousesUrlParamsShape>
): string {
  const params = new URLSearchParams(baseQueryString);

  const setOrDelete = (
    key: string,
    val: string | number | undefined | null
  ) => {
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      params.set(key, String(val));
    } else {
      params.delete(key);
    }
  };

  if ("query" in updates) {
    const trimmed = updates.query?.trim().slice(0, 80) || null;
    setOrDelete("query", trimmed);
  }
  if ("neighborhoodId" in updates) {
    setOrDelete("neighborhoodId", updates.neighborhoodId);
  }
  if ("service" in updates) {
    setOrDelete("service", updates.service);
  }
  if ("openNow" in updates) {
    setOrDelete("openNow", updates.openNow ? "1" : null);
  }
  if ("maxTurnaround" in updates) {
    setOrDelete("maxTurnaround", updates.maxTurnaround);
  }
  if ("maxMinOrder" in updates) {
    setOrDelete("maxMinOrder", updates.maxMinOrder);
  }
  if ("lat" in updates) {
    setOrDelete(
      "lat",
      typeof updates.lat === "number" ? Number(updates.lat.toFixed(3)) : null
    );
  }
  if ("lng" in updates) {
    setOrDelete(
      "lng",
      typeof updates.lng === "number" ? Number(updates.lng.toFixed(3)) : null
    );
  }
  if ("radiusKm" in updates) {
    setOrDelete("radiusKm", updates.radiusKm);
  }
  if ("sort" in updates) {
    setOrDelete(
      "sort",
      updates.sort && updates.sort !== "recommended" ? updates.sort : null
    );
  }

  const qs = params.toString();
  return qs ? `/houses?${qs}` : "/houses";
}
