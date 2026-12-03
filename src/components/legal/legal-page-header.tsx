"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { BUKAVU_TIMEZONE } from "@/lib/format/locale-format";
import { LegalNavTabs } from "./legal-nav-tabs";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

interface LegalPageHeaderProps {
  badge?: string;
  title?: string;
  description?: string;
  lastUpdated?: string;
  activeTab: "terms" | "privacy" | "security" | "consent";
}

export function LegalPageHeader({
  badge,
  title,
  description,
  lastUpdated = "2026-10-07",
  activeTab,
}: LegalPageHeaderProps) {
  const t = useTranslations("legal");
  const tConsent = useTranslations("consentPage");
  const format = useFormatter();
  const locale = useLocale();

  const resolvedBadge =
    badge ??
    (activeTab === "consent"
      ? tConsent("headerBadge")
      : t(`${activeTab}.badge`));
  const resolvedTitle =
    title ??
    (activeTab === "consent"
      ? tConsent("headerTitle")
      : t(`${activeTab}.title`));
  const resolvedDescription =
    description ??
    (activeTab === "consent"
      ? tConsent("headerDescription")
      : t(`${activeTab}.description`));
  const formattedLastUpdated = ISO_DATE_PATTERN.test(lastUpdated)
    ? format.dateTime(new Date(`${lastUpdated}T12:00:00Z`), {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: BUKAVU_TIMEZONE,
      })
    : lastUpdated;

  return (
    <header className="text-center pt-8 sm:pt-12 pb-6 animate-enter">
      <div className="flex justify-center mb-4">
        <Badge
          variant="outline"
          className="px-3.5 py-1 text-xs font-semibold text-primary border-primary/20 bg-primary/5"
        >
          {resolvedBadge}
        </Badge>
      </div>

      <h1 className="font-display font-black text-3xl sm:text-5xl lg:text-6xl tracking-tight text-heading max-w-3xl mx-auto">
        {resolvedTitle}
      </h1>

      <p className="mt-3 text-xs sm:text-sm font-medium text-muted-foreground">
        {t("lastUpdatedLabel", { date: formattedLastUpdated })} •{" "}
        {t("locationLabel")}
      </p>

      <p className="mt-4 text-base sm:text-lg text-foreground/90 max-w-2xl mx-auto leading-relaxed">
        {resolvedDescription}
      </p>

      {locale !== "fr" && activeTab !== "consent" && (
        <p className="mt-3 text-xs text-muted-foreground italic max-w-xl mx-auto">
          {t("authoritativeFrenchNotice")}
        </p>
      )}

      <div className="mt-8 sm:mt-10 flex justify-center">
        <LegalNavTabs activeTab={activeTab} />
      </div>

      <hr className="border-border mt-12 sm:mt-16 mb-16 sm:mb-24" />
    </header>
  );
}
