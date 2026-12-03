"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton placeholder matching the order detail page (/orders/[orderId]) and public tracking page (/track/[token]).
 */
export function OrderDetailSkeleton() {
  const t = useTranslations("orders");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="max-w-5xl mx-auto w-full flex-1 flex flex-col space-y-6"
    >
      <span className="sr-only">{t("loadingOrderDetail")}</span>
      {/* Top navigation row */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-36 rounded animate-shimmer" />
        <Skeleton className="h-4 w-28 rounded animate-shimmer" />
      </div>

      {/* Code badge */}
      <div className="h-16 w-full rounded-2xl bg-primary/10 border border-primary/20 p-4 flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-32 rounded animate-shimmer" />
          <Skeleton className="h-5 w-24 rounded animate-shimmer" />
        </div>
        <Skeleton className="h-8 w-20 rounded-lg animate-shimmer" />
      </div>

      {/* Order Header Card */}
      <div className="rounded-3xl border border-border bg-card p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-44 rounded-lg animate-shimmer" />
          <Skeleton className="h-4 w-32 rounded animate-shimmer" />
          <Skeleton className="h-3.5 w-52 rounded animate-shimmer" />
        </div>
        <Skeleton className="h-8 w-32 rounded-full animate-shimmer" />
      </div>

      {/* Main Grid: Items & Photos on Left, Timeline on Right */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="md:col-span-2 space-y-6">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
            <Skeleton className="h-5 w-36 rounded animate-shimmer" />
            <div className="divide-y divide-border">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-3 flex justify-between items-center">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32 rounded animate-shimmer" />
                    <Skeleton className="h-3 w-20 rounded animate-shimmer" />
                  </div>
                  <Skeleton className="h-4 w-20 rounded animate-shimmer" />
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-border flex justify-between items-center">
              <Skeleton className="h-5 w-24 rounded animate-shimmer" />
              <Skeleton className="h-6 w-32 rounded-lg animate-shimmer" />
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
            <Skeleton className="h-5 w-40 rounded animate-shimmer" />
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3].map((i) => (
                <Skeleton
                  key={i}
                  className="aspect-square rounded-2xl animate-shimmer"
                />
              ))}
            </div>
          </div>
        </div>

        <div className="md:col-span-1 rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
          <Skeleton className="h-5 w-32 rounded animate-shimmer" />
          <div className="space-y-6 pt-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="size-6 rounded-full shrink-0 animate-shimmer" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-28 rounded animate-shimmer" />
                  <Skeleton className="h-3 w-36 rounded animate-shimmer" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
