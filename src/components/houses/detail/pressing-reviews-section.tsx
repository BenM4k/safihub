"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { PressingReviewItem } from "./pressing-review-item";
import { PressingReviewsSummary } from "./pressing-reviews-summary";
import { PressingReviewsFilterBar } from "./pressing-reviews-filter-bar";
import { PressingWriteReviewButton } from "./pressing-write-review-button";
import type { HouseReviewItem, HouseReviewStatsData } from "@/dal/review.dal";

interface PressingReviewsSectionProps {
  houseId: string;
  houseName: string;
  initialReviews: HouseReviewItem[];
  stats: HouseReviewStatsData;
  eligibleOrders?: Array<{ id: string; createdAt: Date }>;
  isAuthenticated?: boolean;
  reviewActionSlot?: ReactNode;
}

export function PressingReviewsSection({
  houseId,
  houseName,
  initialReviews,
  stats,
  eligibleOrders = [],
  isAuthenticated = false,
  reviewActionSlot,
}: PressingReviewsSectionProps) {
  const t = useTranslations("customerHouses");
  const [selectedStarFilter, setSelectedStarFilter] = useState<number | null>(
    null
  );
  const [sortBy, setSortBy] = useState<"recent" | "highest" | "lowest">(
    "recent"
  );
  const [displayCount, setDisplayCount] = useState(5);

  const reviewCount = stats.reviewCount;

  // Derive directly from initialReviews so router.refresh() updates immediately
  const filteredReviews = initialReviews
    .filter((r) => (selectedStarFilter ? r.rating === selectedStarFilter : true))
    .sort((a, b) => {
      if (sortBy === "highest") return b.rating - a.rating;
      if (sortBy === "lowest") return a.rating - b.rating;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const visibleReviews = filteredReviews.slice(0, displayCount);

  return (
    <section
      id="avis"
      className="bg-card rounded-2xl border border-border shadow-xs p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <h2 className="text-xl font-black text-heading tracking-tight font-display">
            {t("reviewsTitle")}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-0.5">
            {t("reviewsSubtitle")}
          </p>
        </div>

        {reviewActionSlot ?? (
          <PressingWriteReviewButton
            houseId={houseId}
            houseName={houseName}
            eligibleOrders={eligibleOrders}
            isAuthenticated={isAuthenticated}
          />
        )}
      </div>

      <PressingReviewsSummary
        stats={stats}
        selectedStarFilter={selectedStarFilter}
        onSelectStarFilter={setSelectedStarFilter}
      />

      <PressingReviewsFilterBar
        reviewCount={reviewCount}
        selectedStarFilter={selectedStarFilter}
        onSelectStarFilter={setSelectedStarFilter}
        sortBy={sortBy}
        onSortChange={setSortBy}
      />

      {visibleReviews.length === 0 ? (
        <div className="py-12 text-center bg-muted/30 rounded-2xl">
          <p className="text-xs sm:text-sm text-muted-foreground font-medium">
            {t("noReviewsYet")}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleReviews.map((rev) => (
            <PressingReviewItem
              key={rev.id}
              review={rev}
              houseName={houseName}
            />
          ))}

          {filteredReviews.length > displayCount && (
            <div className="text-center pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDisplayCount((prev) => prev + 5)}
                className="font-bold text-xs min-h-10 rounded-lg press"
              >
                {t("loadMoreReviews")}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
