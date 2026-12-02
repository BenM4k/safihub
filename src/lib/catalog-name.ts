export interface BilingualCatalogName {
  nameFr?: string | null;
  nameSw?: string | null;
  nameEn?: string | null;
}

/**
 * Picks the localized display name for master catalog entities (items, fabrics, services).
 * Falls back cleanly to French (canonical Bukavu catalog language) when a translation is missing.
 */
export function pickLocalizedName(
  entity: BilingualCatalogName,
  locale?: string | null,
  fallback = ""
): string {
  const normalized = (locale ?? "fr").toLowerCase();
  if (normalized.startsWith("sw") && entity.nameSw?.trim()) {
    return entity.nameSw.trim();
  }
  if (normalized.startsWith("en") && entity.nameEn?.trim()) {
    return entity.nameEn.trim();
  }
  return entity.nameFr?.trim() || entity.nameSw?.trim() || entity.nameEn?.trim() || fallback;
}
