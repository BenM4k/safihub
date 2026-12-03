"use client";

import { useTranslations } from "next-intl";

export function PartnerOrdersHeader() {
  const t = useTranslations("house.orders");

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-5">
      <div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-heading font-display tracking-tight">
          {t("title")}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
          {t("subtitle")}
        </p>
      </div>
    </div>
  );
}
