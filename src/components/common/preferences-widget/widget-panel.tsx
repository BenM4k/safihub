"use client";

import { useTranslations } from "next-intl";
import { PopoverContent } from "@/components/ui/popover";
import type { AppLocale } from "@/i18n/config";
import type { CookiePreferences, TextSize, ThemeMode, UserPreferences } from "./types";
import { WidgetHeader } from "./widget-header";
import { WidgetProfiles } from "./widget-profiles";
import { WidgetControls } from "./widget-controls";
import { WidgetCookies } from "./widget-cookies";
import { WidgetFooter } from "./widget-footer";

interface WidgetPanelProps {
  currentLocale: AppLocale;
  preferences: UserPreferences;
  onClose: () => void;
  onSetTheme: (theme: ThemeMode) => void;
  onSetTextSize: (size: TextSize) => void;
  onToggleHighContrast: () => void;
  onToggleCalmMotion: () => void;
  onToggleReadingFocus: () => void;
  onToggleEasierToSee: () => void;
  onUpdateCookieConsent: (consent: Partial<CookiePreferences>) => void;
  onResetAll: () => void;
}

export function WidgetPanel({
  currentLocale,
  preferences,
  onClose,
  onSetTheme,
  onSetTextSize,
  onToggleHighContrast,
  onToggleCalmMotion,
  onToggleReadingFocus,
  onToggleEasierToSee,
  onUpdateCookieConsent,
  onResetAll,
}: WidgetPanelProps) {
  const t = useTranslations("preferences");

  return (
    <PopoverContent
      side="top"
      align="end"
      sideOffset={12}
      aria-label={t("title")}
      className="w-[calc(100vw-2rem)] sm:w-[380px] max-h-[min(82vh,680px)] rounded-3xl bg-popover border border-border shadow-2xl p-0 flex flex-col overflow-hidden"
    >
      <WidgetHeader currentLocale={currentLocale} onClose={onClose} />

      <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-border">
        <WidgetProfiles
          preferences={preferences}
          onToggleEasierToSee={onToggleEasierToSee}
          onToggleReadingFocus={onToggleReadingFocus}
          onToggleCalmMotion={onToggleCalmMotion}
          onToggleHighContrast={onToggleHighContrast}
        />

        <WidgetControls
          preferences={preferences}
          onSetTheme={onSetTheme}
          onSetTextSize={onSetTextSize}
          onToggleHighContrast={onToggleHighContrast}
          onToggleCalmMotion={onToggleCalmMotion}
        />

        <WidgetCookies
          cookieConsent={preferences.cookieConsent}
          onUpdateConsent={onUpdateCookieConsent}
        />
      </div>

      <WidgetFooter onResetAll={onResetAll} />
    </PopoverContent>
  );
}
