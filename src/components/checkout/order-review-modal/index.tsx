"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { NeighborhoodRecord } from "@/dal";
import type { TimeSlot } from "@/services/availability";
import type { ReviewLineItem } from "../build-review-lines";
import { ReviewDetails } from "./review-details";
import { ReviewLines } from "./review-lines";

export interface OrderReviewModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
  houseName: string;
  customerName: string;
  slot: TimeSlot;
  neighborhood?: NeighborhoodRecord;
  landmark: string;
  phone: string;
  lines: ReviewLineItem[];
  hasCompleteLines: boolean;
  totalItemsCount: number;
  subtotalCdf: number | null;
  deliveryFeeCdf: number | null;
  totalDue: number | null;
  usdEquivalentFormatted: string | null;
  isEstimating: boolean;
  estimateError: string | null;
}

/**
 * Confirmation modal displaying the complete order summary before submission.
 * Uses Button instead of AlertDialogAction so the modal remains open while submitting.
 */
export function OrderReviewModal({
  open,
  onCancel,
  onConfirm,
  isSubmitting,
  houseName,
  customerName,
  slot,
  neighborhood,
  landmark,
  phone,
  lines,
  hasCompleteLines,
  totalItemsCount,
  subtotalCdf,
  deliveryFeeCdf,
  totalDue,
  usdEquivalentFormatted,
  isEstimating,
  estimateError,
}: OrderReviewModalProps) {
  const t = useTranslations("checkout");

  if (!open) return null;

  const confirmDisabled =
    isSubmitting ||
    isEstimating ||
    Boolean(estimateError) ||
    !hasCompleteLines ||
    totalDue === null;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) {
          onCancel();
        }
      }}
    >
      <AlertDialogContent className="max-h-[85dvh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("reviewTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("reviewDescription")}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          {estimateError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{estimateError}</AlertDescription>
            </Alert>
          )}

          <ReviewDetails
            houseName={houseName}
            customerName={customerName}
            slot={slot}
            neighborhood={neighborhood}
            landmark={landmark}
            phone={phone}
          />

          <ReviewLines
            lines={lines}
            totalItemsCount={totalItemsCount}
            subtotalCdf={subtotalCdf}
            deliveryFeeCdf={deliveryFeeCdf}
            totalDue={totalDue}
            usdEquivalentFormatted={usdEquivalentFormatted}
          />
        </div>

        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {t("reviewEdit")}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={confirmDisabled}
            className="gap-2"
          >
            {isSubmitting ? (
              <>
                <Spinner className="size-4" aria-hidden="true" />
                <span>{t("submitting")}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>{t("reviewConfirm")}</span>
              </>
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
