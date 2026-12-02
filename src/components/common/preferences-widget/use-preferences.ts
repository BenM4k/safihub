"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useTheme } from "next-themes";
import {
  type UserPreferences,
  type ThemeMode,
  type TextSize,
  DEFAULT_PREFERENCES,
} from "./types";
import {
  applyDomClasses,
  clearPriorEasierToSee,
  persistPreferences,
  readPriorEasierToSee,
  readStoredPreferences,
  savePriorEasierToSee,
  type PriorEasierToSeeSnapshot,
} from "./preferences-storage";

export function usePreferences() {
  const { theme: nextTheme, setTheme: setNextTheme } = useTheme();
  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [isLoaded, setIsLoaded] = useState(false);
  const priorEasierToSeeRef = useRef<PriorEasierToSeeSnapshot | null>(null);

  const effectiveTheme: ThemeMode =
    nextTheme === "dark" || nextTheme === "light" || nextTheme === "system"
      ? (nextTheme as ThemeMode)
      : preferences.theme;

  useEffect(() => {
    try {
      const merged = readStoredPreferences();
      if (merged) {
        queueMicrotask(() => {
          setPreferences(merged);
        });
        applyDomClasses(merged);
      } else {
        applyDomClasses(DEFAULT_PREFERENCES);
      }
      const storedPrior = readPriorEasierToSee();
      if (storedPrior) {
        priorEasierToSeeRef.current = storedPrior;
      }
    } catch {
      applyDomClasses(DEFAULT_PREFERENCES);
    } finally {
      queueMicrotask(() => {
        setIsLoaded(true);
      });
    }
  }, []);

  useEffect(() => {
    if (
      !isLoaded ||
      preferences.theme !== "system" ||
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyDomClasses(preferences);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [isLoaded, preferences]);

  const savePreferences = useCallback((newPrefs: UserPreferences) => {
    setPreferences(newPrefs);
    applyDomClasses(newPrefs);
    persistPreferences(newPrefs);
  }, []);

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      setNextTheme(theme);
      savePreferences({ ...preferences, theme });
    },
    [preferences, savePreferences, setNextTheme]
  );

  const setTextSize = useCallback(
    (textSize: TextSize) => {
      savePreferences({ ...preferences, textSize });
    },
    [preferences, savePreferences]
  );

  const toggleHighContrast = useCallback(() => {
    savePreferences({ ...preferences, highContrast: !preferences.highContrast });
  }, [preferences, savePreferences]);

  const toggleCalmMotion = useCallback(() => {
    savePreferences({ ...preferences, calmMotion: !preferences.calmMotion });
  }, [preferences, savePreferences]);

  const toggleReadingFocus = useCallback(() => {
    savePreferences({
      ...preferences,
      readingFocus: !preferences.readingFocus,
      calmMotion: !preferences.readingFocus ? true : preferences.calmMotion,
    });
  }, [preferences, savePreferences]);

  const toggleEasierToSee = useCallback(() => {
    const next = !preferences.easierToSee;
    if (next) {
      const prior: PriorEasierToSeeSnapshot = {
        textSize: preferences.textSize,
        highContrast: preferences.highContrast,
      };
      priorEasierToSeeRef.current = prior;
      savePriorEasierToSee(prior);
      savePreferences({
        ...preferences,
        easierToSee: true,
        textSize: "large",
        highContrast: true,
      });
    } else {
      const prior = priorEasierToSeeRef.current ?? readPriorEasierToSee();
      priorEasierToSeeRef.current = null;
      clearPriorEasierToSee();
      savePreferences({
        ...preferences,
        easierToSee: false,
        textSize: prior ? prior.textSize : "default",
        highContrast: prior ? prior.highContrast : false,
      });
    }
  }, [preferences, savePreferences]);

  const updateCookieConsent = useCallback(
    (consent: Partial<UserPreferences["cookieConsent"]>) => {
      savePreferences({
        ...preferences,
        cookieConsent: {
          ...preferences.cookieConsent,
          ...consent,
          essential: true,
        },
      });
    },
    [preferences, savePreferences]
  );

  const resetAll = useCallback(() => {
    priorEasierToSeeRef.current = null;
    clearPriorEasierToSee();
    setNextTheme("system");
    savePreferences(DEFAULT_PREFERENCES);
  }, [savePreferences, setNextTheme]);

  return {
    preferences: {
      ...preferences,
      theme: effectiveTheme,
    },
    isLoaded,
    setTheme,
    setTextSize,
    toggleHighContrast,
    toggleCalmMotion,
    toggleReadingFocus,
    toggleEasierToSee,
    updateCookieConsent,
    resetAll,
  };
}
