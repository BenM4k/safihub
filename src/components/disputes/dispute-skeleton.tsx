"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton placeholder matching the dispute reporting form (/orders/[orderId]/dispute).
 */
export function DisputeSkeleton() {
  const t = useTranslations("disputes");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="max-w-2xl mx-auto px-4 sm:px-6 space-y-6"
    >
      <span className="sr-only">{t("loadingDisputeForm")}</span>
      {/* Back link */}
      <Skeleton className="h-4 w-48 rounded animate-shimmer" />

      {/* Main card */}
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-6 w-44 rounded-lg animate-shimmer" />
          <Skeleton className="h-4 w-72 rounded animate-shimmer" />
        </div>

        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <Skeleton className="h-4 w-32 rounded animate-shimmer" />
            <Skeleton className="h-12 w-full rounded-xl animate-shimmer" />
          </div>

          <div className="space-y-2">
            <Skeleton className="h-4 w-36 rounded animate-shimmer" />
            <Skeleton className="h-28 w-full rounded-xl animate-shimmer" />
          </div>

          <div className="space-y-2">
            <Skeleton className="h-4 w-40 rounded animate-shimmer" />
            <Skeleton className="h-24 w-full rounded-2xl animate-shimmer" />
          </div>
        </div>

        <Skeleton className="h-12 w-full rounded-full mt-4 animate-shimmer" />
      </div>
    </div>
  );
}
