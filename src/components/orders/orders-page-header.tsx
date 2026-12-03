"use client";

import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

export function OrdersPageHeader() {
  const t = useTranslations("orders");

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition mb-2"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>{t("backHome")}</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-heading tracking-tight">
          {t("title")}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      <Link
        href="/houses"
        className="inline-flex items-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs sm:text-sm hover:bg-primary-hover transition shadow-sm w-fit press"
      >
        <Plus className="size-4" aria-hidden="true" />
        <span>{t("newOrder")}</span>
      </Link>
    </div>
  );
}
