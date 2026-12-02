"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@ui-sdk/react/toast";
import {
  DEFAULT_NEARBY_RADIUS_KM,
  latLngSchema,
  type LatLng,
} from "@/lib/validations/location";
import type { HousesUrlParamsShape } from "@/lib/houses-query";
import {
  getCachedUserCoords,
  hasSeenLocationPrompt,
  saveCachedUserCoords,
  setRadiusFilterSavedActive,
  setSavedRadiusKm,
} from "./location-preferences";

interface UseHousesGeolocationParams {
  initialLat?: number;
  initialLng?: number;
  initialRadiusKm?: number;
  navigateWithFilters: (updates: Partial<HousesUrlParamsShape>) => void;
}

export function useHousesGeolocation({
  initialLat,
  initialLng,
  initialRadiusKm,
  navigateWithFilters,
}: UseHousesGeolocationParams) {
  const tMap = useTranslations("mapLocation");

  const [userLocation, setUserLocation] = useState<LatLng | null>(() => {
    if (typeof initialLat === "number" && typeof initialLng === "number") {
      return { lat: initialLat, lng: initialLng };
    }
    return null;
  });

  const [radiusKm, setRadiusKm] = useState<number | null>(() =>
    typeof initialRadiusKm === "number" ? initialRadiusKm : null
  );

  const [isLocationPromptOpen, setIsLocationPromptOpen] = useState(false);

  // Sync URL-driven geo filter updates (back/forward navigation)
  const geoKey = `${initialLat ?? ""}:${initialLng ?? ""}:${initialRadiusKm ?? ""}`;
  const [prevGeoKey, setPrevGeoKey] = useState(geoKey);
  if (geoKey !== prevGeoKey) {
    setPrevGeoKey(geoKey);
    if (
      typeof initialLat === "number" &&
      typeof initialLng === "number" &&
      typeof initialRadiusKm === "number"
    ) {
      setUserLocation({ lat: initialLat, lng: initialLng });
      setRadiusKm(initialRadiusKm);
    } else {
      setRadiusKm(null);
    }
  }

  // Defer first-visit geolocation prompt to idle callback so initial hydration stays light
  useEffect(() => {
    if (hasSeenLocationPrompt()) return;

    let idleId: number | null = null;
    let timeoutId: number | null = null;

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(
        () => setIsLocationPromptOpen(true),
        { timeout: 3000 }
      );
    } else {
      timeoutId = window.setTimeout(() => setIsLocationPromptOpen(true), 2000);
    }

    return () => {
      if (idleId !== null && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
    };
  }, []);

  const handleApplyNearbyRadius = useCallback(
    (coords: LatLng, customRadiusKm: number = DEFAULT_NEARBY_RADIUS_KM) => {
      setUserLocation(coords);
      setRadiusKm(customRadiusKm);
      setRadiusFilterSavedActive(true);
      setSavedRadiusKm(customRadiusKm);
      navigateWithFilters({
        lat: coords.lat,
        lng: coords.lng,
        radiusKm: customRadiusKm,
      });
    },
    [navigateWithFilters]
  );

  const handleSelectRadiusKm = useCallback(
    (nextRadiusKm: number | null) => {
      if (nextRadiusKm === null) {
        setRadiusKm(null);
        setRadiusFilterSavedActive(false);
        setSavedRadiusKm(null);
        navigateWithFilters({ lat: null, lng: null, radiusKm: null });
        return;
      }

      const existingCoords = userLocation ?? getCachedUserCoords();
      if (existingCoords) {
        handleApplyNearbyRadius(existingCoords, nextRadiusKm);
        return;
      }

      if (typeof navigator !== "undefined" && "geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const coords = {
              lat: Number(pos.coords.latitude.toFixed(6)),
              lng: Number(pos.coords.longitude.toFixed(6)),
            };
            const parsed = latLngSchema.safeParse(coords);
            if (!parsed.success) {
              toast.error(tMap("outsideBukavu"));
              return;
            }
            saveCachedUserCoords(coords);
            handleApplyNearbyRadius(coords, nextRadiusKm);
          },
          () => toast.error(tMap("geoDenied")),
          { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
        );
      } else {
        toast.error(tMap("geoUnsupported"));
      }
    },
    [userLocation, handleApplyNearbyRadius, navigateWithFilters, tMap]
  );

  const handleClearRadiusFilter = useCallback(() => {
    setRadiusKm(null);
    setRadiusFilterSavedActive(false);
    setSavedRadiusKm(null);
    navigateWithFilters({ lat: null, lng: null, radiusKm: null });
  }, [navigateWithFilters]);

  const resetRadiusState = useCallback(() => {
    setRadiusKm(null);
    setRadiusFilterSavedActive(false);
    setSavedRadiusKm(null);
  }, []);

  return {
    userLocation,
    radiusKm,
    isLocationPromptOpen,
    setIsLocationPromptOpen,
    handleApplyNearbyRadius,
    handleSelectRadiusKm,
    handleClearRadiusFilter,
    resetRadiusState,
  };
}
