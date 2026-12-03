"use client";

import { useTranslations } from "next-intl";

export function AccountPageHeader() {
  const t = useTranslations("account");

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-black text-heading tracking-tight">
        {t("title")}
      </h1>
      <p className="text-xs sm:text-sm text-muted-foreground mt-1">
        {t("subtitle")}
      </p>
    </div>
  );
}
