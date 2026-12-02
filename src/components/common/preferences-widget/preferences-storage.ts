import {
  DEFAULT_PREFERENCES,
  STORAGE_KEYS,
  type TextSize,
  type UserPreferences,
} from "./types";

export interface PriorEasierToSeeSnapshot {
  textSize: TextSize;
  highContrast: boolean;
}

export function applyDomClasses(prefs: UserPreferences): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  const isDark =
    prefs.theme === "dark" ||
    (prefs.theme === "system" &&
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", isDark);

  root.classList.remove(
    "text-size-medium",
    "text-size-large",
    "text-size-xlarge"
  );
  if (prefs.textSize !== "default") {
    root.classList.add(`text-size-${prefs.textSize}`);
  }

  root.classList.toggle("high-contrast", prefs.highContrast);
  root.classList.toggle("reduce-motion", prefs.calmMotion);
  root.classList.toggle("reading-focus", prefs.readingFocus);
  root.classList.toggle("easier-to-see", prefs.easierToSee);
}

export function readStoredPreferences(): UserPreferences | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.PREFERENCES);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      cookieConsent: {
        ...DEFAULT_PREFERENCES.cookieConsent,
        ...(parsed.cookieConsent || {}),
      },
    };
  } catch {
    return null;
  }
}

export function persistPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(prefs));
    localStorage.setItem(STORAGE_KEYS.THEME, prefs.theme);
    localStorage.setItem(
      STORAGE_KEYS.COOKIE_CONSENT,
      JSON.stringify(prefs.cookieConsent)
    );
    document.cookie = `SAFIHUB_CONSENT=${encodeURIComponent(
      JSON.stringify(prefs.cookieConsent)
    )}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // localStorage may fail in private mode
  }
}

export function readPriorEasierToSee(): PriorEasierToSeeSnapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRIOR_EASIER_TO_SEE);
    return raw ? (JSON.parse(raw) as PriorEasierToSeeSnapshot) : null;
  } catch {
    return null;
  }
}

export function savePriorEasierToSee(snapshot: PriorEasierToSeeSnapshot): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.PRIOR_EASIER_TO_SEE,
      JSON.stringify(snapshot)
    );
  } catch {
    // localStorage may fail in private mode
  }
}

export function clearPriorEasierToSee(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.PRIOR_EASIER_TO_SEE);
  } catch {
    // localStorage may fail in private mode
  }
}
