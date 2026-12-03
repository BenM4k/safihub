"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading skeleton matching the typography, navigation tabs, and multi-section
 * layout of SafiHub legal documentation pages (/terms, /privacy, /security, /consent).
 */
export function LegalPageSkeleton({
  activeTab,
  activeTabLabel,
}: {
  activeTab?: "terms" | "privacy" | "security" | "consent";
  activeTabLabel?: string;
}) {
  const t = useTranslations("legal");
  const resolvedLabel = activeTab ? t(`tabs.${activeTab}`) : activeTabLabel;

  return (
    <article
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="space-y-16 sm:space-y-24 lg:space-y-28"
    >
      <span className="sr-only">
        {resolvedLabel
          ? t("loadingDocumentNamed", { title: resolvedLabel })
          : t("loadingDocument")}
      </span>

      {/* Header Skeleton */}
      <header className="text-center pt-8 sm:pt-12 pb-6">
        <div className="flex justify-center mb-4">
          <Skeleton className="h-6 w-44 rounded-full animate-shimmer" />
        </div>
        <Skeleton className="h-10 sm:h-14 w-3/4 max-w-xl rounded-2xl mx-auto mt-4 animate-shimmer" />
        <Skeleton className="h-4 w-52 rounded-md mx-auto mt-3 animate-shimmer" />
        <div className="space-y-2 max-w-2xl mx-auto mt-4">
          <Skeleton className="h-4 w-full rounded animate-shimmer" />
          <Skeleton className="h-4 w-4/5 mx-auto rounded animate-shimmer" />
        </div>

        {/* Nav Tabs Skeleton */}
        <div className="mt-8 sm:mt-10 flex justify-center">
          <div className="h-12 w-full max-w-xl rounded-full bg-muted border border-border p-1 flex items-center justify-between gap-1">
            <Skeleton className="h-10 w-1/4 rounded-full animate-shimmer" />
            <Skeleton className="h-10 w-1/4 rounded-full animate-shimmer" />
            <Skeleton className="h-10 w-1/4 rounded-full animate-shimmer" />
            <Skeleton className="h-10 w-1/4 rounded-full animate-shimmer" />
          </div>
        </div>

        <hr className="border-border mt-12 sm:mt-16 mb-16 sm:mb-24" />
      </header>

      {/* Section 1 Skeleton */}
      <section className="space-y-4">
        <Skeleton className="h-8 w-64 rounded-lg mb-6 animate-shimmer" />
        <div className="space-y-2.5">
          <Skeleton className="h-4 w-full rounded animate-shimmer" />
          <Skeleton className="h-4 w-11/12 rounded animate-shimmer" />
          <Skeleton className="h-4 w-4/5 rounded animate-shimmer" />
        </div>
        <div className="mt-6 p-5 rounded-2xl bg-card border border-border space-y-2">
          <Skeleton className="h-4 w-40 rounded animate-shimmer" />
          <Skeleton className="h-3.5 w-full rounded animate-shimmer" />
          <Skeleton className="h-3.5 w-3/4 rounded animate-shimmer" />
        </div>
      </section>

      {/* Section 2 Skeleton */}
      <section className="space-y-4">
        <Skeleton className="h-8 w-72 rounded-lg mb-6 animate-shimmer" />
        <div className="space-y-2.5">
          <Skeleton className="h-4 w-full rounded animate-shimmer" />
          <Skeleton className="h-4 w-10/12 rounded animate-shimmer" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="p-5 rounded-2xl bg-card border border-border space-y-2"
            >
              <Skeleton className="size-8 rounded-lg mb-2 animate-shimmer" />
              <Skeleton className="h-4 w-32 rounded animate-shimmer" />
              <Skeleton className="h-3.5 w-full rounded animate-shimmer" />
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
