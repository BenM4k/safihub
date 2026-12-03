"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { MessageSquarePlus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

const PressingReviewFormDialog = dynamic(
  () =>
    import("./pressing-review-form-dialog").then(
      (m) => m.PressingReviewFormDialog
    ),
  { ssr: false }
);

interface PressingWriteReviewButtonProps {
  houseId: string;
  houseName: string;
  eligibleOrders: Array<{ id: string; createdAt: Date }>;
  isAuthenticated: boolean;
}

export function PressingWriteReviewFallback() {
  const t = useTranslations("customerHouses");

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled
      className="font-bold text-xs gap-1.5 shrink-0 min-h-10 border-primary/40 text-primary rounded-lg opacity-80"
    >
      <MessageSquarePlus className="size-3.5" aria-hidden="true" />
      <span>{t("writeReview")}</span>
    </Button>
  );
}

export function PressingWriteReviewButton({
  houseId,
  houseName,
  eligibleOrders,
  isAuthenticated,
}: PressingWriteReviewButtonProps) {
  const t = useTranslations("customerHouses");
  const router = useRouter();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [eligibilityNotice, setEligibilityNotice] = useState<string | null>(
    null
  );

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

  return (
    <>
      <div className="flex flex-col items-start sm:items-end gap-2">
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
      </div>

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
    </>
  );
}
