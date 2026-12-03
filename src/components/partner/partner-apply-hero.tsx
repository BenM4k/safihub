"use client";

import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";

export function PartnerApplyHero() {
  const t = useTranslations("partnerApply");

  return (
    <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 stack gap-3 animate-enter">
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mx-auto">
        <Sparkles className="size-3.5" aria-hidden="true" />
        <span>{t("networkBadge")}</span>
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-heading tracking-tight">
        {t("title")}
      </h1>
      <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
        {t("subtitle")}
      </p>
    </div>
  );
}
