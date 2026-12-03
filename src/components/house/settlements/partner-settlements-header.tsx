"use client";

import { useTranslations } from "next-intl";

export function PartnerSettlementsHeader() {
  const t = useTranslations("house.settlements");

  return (
    <div className="border-b border-border/60 pb-5">
      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-heading font-display tracking-tight">
        {t("title")}
      </h1>
      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
        {t("subtitle")}
      </p>
    </div>
  );
}
