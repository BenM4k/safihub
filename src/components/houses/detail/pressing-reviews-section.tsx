"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { MessageSquarePlus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { PressingReviewItem } from "./pressing-review-item";
import { PressingReviewsSummary } from "./pressing-reviews-summary";
import { PressingReviewsFilterBar } from "./pressing-reviews-filter-bar";
import type { HouseReviewItem, HouseReviewStatsData } from "@/dal/review.dal";

const PressingReviewFormDialog = dynamic(
  () =>
    import("./pressing-review-form-dialog").then(
      (m) => m.PressingReviewFormDialog
    ),
  { ssr: false }
);

interface PressingReviewsSectionProps {
  houseId: string;
  houseName: string;
  initialReviews: HouseReviewItem[];
  stats: HouseReviewStatsData;
  eligibleOrders: Array<{ id: string; createdAt: Date }>;
  isAuthenticated: boolean;
}

export function PressingReviewsSection({
  houseId,
  houseName,
  initialReviews,
  stats,
  eligibleOrders,
  isAuthenticated,
}: PressingReviewsSectionProps) {
  const t = useTranslations("customerHouses");
  const router = useRouter();
  const [selectedStarFilter, setSelectedStarFilter] = useState<number | null>(
    null
  );
  const [sortBy, setSortBy] = useState<"recent" | "highest" | "lowest">(
    "recent"
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [displayCount, setDisplayCount] = useState(5);
  const [eligibilityNotice, setEligibilityNotice] = useState<string | null>(
    null
  );

  const reviewCount = stats.reviewCount;

  const handleWriteReviewClick = () => {
    if (!isAuthenticated) {
      const returnUrl =
        typeof window !== "undefined"
          ? encodeURIComponent(window.location.pathname)
          : "";
      router.push(`/login?callbackUrl=${returnUrl}`);
      return;
    }
    if (eligibleOrders.length === 0) {
      setEligibilityNotice(t("reviewEligibilityNotice"));
      return;
    }
    setIsDialogOpen(true);
  };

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

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleWriteReviewClick}
          className="font-bold text-xs gap-1.5 shrink-0 min-h-10 border-primary/40 text-primary hover:bg-primary/5 rounded-lg press cursor-pointer"
        >
          <MessageSquarePlus className="size-3.5" aria-hidden="true" />
          <span>{t("writeReview")}</span>
        </Button>
      </div>

      {eligibilityNotice && (
        <div className="border-l-2 border-primary/50 bg-muted/40 pl-3.5 p-3 rounded-r-xl text-xs text-muted-foreground font-medium flex items-center justify-between animate-in fade-in">
          <span>{eligibilityNotice}</span>
          <button
            type="button"
            onClick={() => setEligibilityNotice(null)}
            aria-label={t("dismissNoticeAria")}
            className="min-h-8 min-w-8 flex items-center justify-center text-muted-foreground hover:text-foreground ml-2 cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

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

      {isDialogOpen && (
        <PressingReviewFormDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          houseId={houseId}
          houseName={houseName}
          eligibleOrders={eligibleOrders}
          onReviewSubmitted={() => {
            router.refresh();
          }}
        />
      )}
    </section>
  );
}
