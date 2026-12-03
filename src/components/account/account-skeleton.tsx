"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton placeholder matching the customer account page (/account).
 */
export function AccountSkeleton({
  hideHeader = false,
}: {
  hideHeader?: boolean;
} = {}) {
  const t = useTranslations("account");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="max-w-4xl mx-auto w-full space-y-8"
    >
      <span className="sr-only">{t("loadingAccount")}</span>

      {/* Header */}
      {!hideHeader && (
        <div className="space-y-2">
          <Skeleton className="h-8 w-44 rounded-lg animate-shimmer" />
          <Skeleton className="h-4 w-72 rounded animate-shimmer" />
        </div>
      )}

      {/* 2-column grid: Profile + Addresses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
          <Skeleton className="h-5 w-36 rounded animate-shimmer" />
          <div className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-16 rounded animate-shimmer" />
              <Skeleton className="h-11 w-full rounded-xl animate-shimmer" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-24 rounded animate-shimmer" />
              <Skeleton className="h-11 w-full rounded-xl animate-shimmer" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-20 rounded animate-shimmer" />
              <Skeleton className="h-11 w-full rounded-xl animate-shimmer" />
            </div>
            <Skeleton className="h-11 w-32 rounded-full mt-4 animate-shimmer" />
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <Skeleton className="h-5 w-32 rounded animate-shimmer" />
            <Skeleton className="h-11 w-28 rounded-xl animate-shimmer" />
          </div>
          <div className="space-y-3 pt-2">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="p-4 rounded-2xl border border-border bg-muted/40 space-y-2"
              >
                <Skeleton className="h-4 w-28 rounded animate-shimmer" />
                <Skeleton className="h-3 w-40 rounded animate-shimmer" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Consents History Card */}
      <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
        <Skeleton className="h-5 w-48 rounded animate-shimmer" />
        <Skeleton className="h-20 w-full rounded-2xl animate-shimmer" />
      </div>
    </div>
  );
}
