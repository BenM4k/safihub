"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton placeholder matching the NotificationsView layout.
 */
export function NotificationsSkeleton() {
  const t = useTranslations("notifications");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="w-full max-w-4xl mx-auto flex-1 flex flex-col space-y-4"
    >
      <span className="sr-only">{t("loadingNotifications")}</span>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-48 rounded-lg animate-shimmer" />
            <Skeleton className="h-5 w-8 rounded-full animate-shimmer" />
          </div>
          <Skeleton className="h-4 w-64 rounded animate-shimmer" />
        </div>
        <Skeleton className="h-11 w-40 rounded-xl animate-shimmer" />
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 pb-2">
        <Skeleton className="h-10 w-24 rounded-full animate-shimmer" />
        <Skeleton className="h-10 w-28 rounded-full animate-shimmer" />
      </div>

      {/* Notifications list */}
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-2xs flex items-start gap-4"
          >
            <Skeleton className="size-10 rounded-xl shrink-0 mt-0.5 animate-shimmer" />
            <div className="space-y-2 flex-1">
              <div className="flex justify-between items-start gap-2">
                <Skeleton className="h-4 w-44 rounded animate-shimmer" />
                <Skeleton className="h-3 w-20 rounded animate-shimmer" />
              </div>
              <Skeleton className="h-3.5 w-full max-w-md rounded animate-shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
