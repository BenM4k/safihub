"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton placeholder matching the customer orders list page (/orders).
 */
export function OrdersListSkeleton({
  hideHeader = false,
}: {
  hideHeader?: boolean;
} = {}) {
  const t = useTranslations("orders");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="max-w-5xl mx-auto w-full flex-1 flex flex-col space-y-6"
    >
      <span className="sr-only">{t("loadingOrders")}</span>
      {/* Header Skeleton */}
      {!hideHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-20 rounded animate-shimmer" />
            <Skeleton className="h-8 w-48 rounded-lg animate-shimmer" />
            <Skeleton className="h-4 w-72 rounded animate-shimmer" />
          </div>
          <Skeleton className="h-11 w-40 rounded-xl animate-shimmer" />
        </div>
      )}

      {/* Tabs Skeleton */}
      <div className="flex gap-2 border-b border-border pb-3">
        <Skeleton className="h-10 w-36 rounded-full animate-shimmer" />
        <Skeleton className="h-10 w-32 rounded-full animate-shimmer" />
      </div>

      {/* Order Cards List */}
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-2xs space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
              <div className="flex items-center gap-3">
                <Skeleton className="size-12 rounded-2xl shrink-0 animate-shimmer" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-36 rounded animate-shimmer" />
                  <Skeleton className="h-3 w-24 rounded animate-shimmer" />
                </div>
              </div>
              <Skeleton className="h-7 w-28 rounded-full animate-shimmer" />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex gap-4">
                <div className="space-y-1">
                  <Skeleton className="h-3 w-16 rounded animate-shimmer" />
                  <Skeleton className="h-4 w-24 rounded animate-shimmer" />
                </div>
                <div className="space-y-1">
                  <Skeleton className="h-3 w-16 rounded animate-shimmer" />
                  <Skeleton className="h-4 w-28 rounded animate-shimmer" />
                </div>
              </div>
              <Skeleton className="h-10 w-28 rounded-xl animate-shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
