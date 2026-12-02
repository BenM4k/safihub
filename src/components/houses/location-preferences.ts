import type { LatLng } from "@/lib/validations/location";

export const USER_COORDS_STORAGE_KEY = "safihub_user_coords";
const PROMPT_STORAGE_KEY = "safihub_geo_prompt_seen";
const RADIUS_ACTIVE_STORAGE_KEY = "safihub_radius_filter_active";
const RADIUS_KM_STORAGE_KEY = "safihub_radius_km";

let hasSeenPromptInMemory = false;

export function hasSeenLocationPrompt(): boolean {
  if (hasSeenPromptInMemory) return true;
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    hasSeenPromptInMemory = true;
    return true;
  }
  try {
    if (window.sessionStorage.getItem(PROMPT_STORAGE_KEY) === "1") {
      hasSeenPromptInMemory = true;
      return true;
    }
  } catch {
    // Ignore storage errors in strict privacy mode
  }
  return false;
}

export function markLocationPromptSeen(): void {
  hasSeenPromptInMemory = true;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PROMPT_STORAGE_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

export function getCachedUserCoords(): LatLng | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(USER_COORDS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { lat?: unknown; lng?: unknown };
    if (typeof parsed.lat === "number" && typeof parsed.lng === "number") {
      return { lat: parsed.lat, lng: parsed.lng };
    }
  } catch {
    // Ignore storage/parse errors
  }
  return null;
}

export function isRadiusFilterSavedActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(RADIUS_ACTIVE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setRadiusFilterSavedActive(active: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(RADIUS_ACTIVE_STORAGE_KEY, active ? "1" : "0");
  } catch {
    // Ignore storage errors
  }
}

export function getSavedRadiusKm(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(RADIUS_KM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function setSavedRadiusKm(radiusKm: number | null): void {
  if (typeof window === "undefined") return;
  try {
    if (radiusKm === null) {
      window.sessionStorage.removeItem(RADIUS_KM_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(RADIUS_KM_STORAGE_KEY, String(radiusKm));
    }
  } catch {
    // Ignore storage errors
  }
}

export function saveCachedUserCoords(coords: LatLng): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      USER_COORDS_STORAGE_KEY,
      JSON.stringify(coords)
    );
    setRadiusFilterSavedActive(true);
  } catch {
    // Ignore storage errors
  }
}
