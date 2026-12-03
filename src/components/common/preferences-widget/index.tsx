"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { UserCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AppLocale } from "@/i18n/config";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { shouldShowCustomerBottomNav } from "@/components/customer/customer-bottom-nav";
import { usePreferences } from "./use-preferences";

const WidgetPanel = dynamic(
  () => import("./widget-panel").then((m) => m.WidgetPanel),
  { ssr: false }
);

export function PreferencesWidget() {
  const pathname = usePathname() || "";
  const hasPortalBottomNav =
    pathname.startsWith("/partner/") ||
    pathname.startsWith("/courier") ||
    pathname.startsWith("/admin");
  const hasBottomNav =
    shouldShowCustomerBottomNav(pathname) || hasPortalBottomNav;
  const t = useTranslations("preferences");
  const currentLocale = useLocale() as AppLocale;
  const [isOpen, setIsOpen] = useState(false);

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
  }, []);

  const {
    preferences,
    setTheme,
    setTextSize,
    toggleHighContrast,
    toggleCalmMotion,
    toggleReadingFocus,
    toggleEasierToSee,
    updateCookieConsent,
    resetAll,
  } = usePreferences();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.altKey && (event.key === "a" || event.key === "A")) {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div
      className={cn(
        "fixed right-4 md:bottom-6 md:right-6 z-50 print:hidden",
        hasBottomNav ? "bottom-[4.25rem]" : "bottom-5"
      )}
    >
      <Popover open={isOpen} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          aria-label={isOpen ? t("close") : t("open")}
          className={cn(
            "size-13 sm:size-14 rounded-full border shadow-xl flex flex-col items-center justify-center gap-0.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-all press",
            isOpen
              ? "bg-heading text-background border-heading"
              : "bg-card/95 backdrop-blur-md border-border text-heading hover:border-primary/50"
          )}
        >
          {isOpen ? (
            <X className="size-6 stroke-[2.5]" aria-hidden="true" />
          ) : (
            <>
              <div className="size-6 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                <UserCheck className="size-4 stroke-[2.5]" aria-hidden="true" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-heading group-hover:text-primary leading-none">
                {currentLocale}
              </span>
            </>
          )}
        </PopoverTrigger>

        {isOpen && (
          <WidgetPanel
            currentLocale={currentLocale}
            preferences={preferences}
            onClose={() => handleOpenChange(false)}
            onSetTheme={setTheme}
            onSetTextSize={setTextSize}
            onToggleHighContrast={toggleHighContrast}
            onToggleCalmMotion={toggleCalmMotion}
            onToggleReadingFocus={toggleReadingFocus}
            onToggleEasierToSee={toggleEasierToSee}
            onUpdateCookieConsent={updateCookieConsent}
            onResetAll={resetAll}
          />
        )}
      </Popover>
    </div>
  );
}

export { PreferencesWidget as LanguageSwitcher };
