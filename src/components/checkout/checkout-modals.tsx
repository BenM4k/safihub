"use client";

import dynamic from "next/dynamic";
import type { NeighborhoodRecord } from "@/dal";
import type { TimeSlot } from "@/services/availability";
import type { ReviewLineItem } from "./build-review-lines";

const PriceChangeModal = dynamic(
  () => import("./price-change-modal").then((m) => m.PriceChangeModal),
  { ssr: false }
);

const OrderReviewModal = dynamic(
  () => import("./order-review-modal").then((m) => m.OrderReviewModal),
  { ssr: false }
);

interface CheckoutModalsProps {
  priceChangeDetails: Record<string, unknown> | null;
  onConfirmPriceChange: () => void;
  onCancelPriceChange: () => void;
  isReviewOpen: boolean;
  onCancelReview: () => void;
  onConfirmOrder: () => void;
  isSubmitting: boolean;
  houseName: string;
  customerName: string;
  selectedSlot: TimeSlot | null;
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
 * Lazy-loaded checkout confirmation and price-change dialogs mounted only when open.
 */
export function CheckoutModals({
  priceChangeDetails,
  onConfirmPriceChange,
  onCancelPriceChange,
  isReviewOpen,
  onCancelReview,
  onConfirmOrder,
  isSubmitting,
  houseName,
  customerName,
  selectedSlot,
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
}: CheckoutModalsProps) {
  return (
    <>
      {priceChangeDetails && (
        <PriceChangeModal
          isOpen={Boolean(priceChangeDetails)}
          details={priceChangeDetails}
          onConfirm={onConfirmPriceChange}
          onCancel={onCancelPriceChange}
        />
      )}

      {isReviewOpen && selectedSlot && (
        <OrderReviewModal
          open={isReviewOpen}
          onCancel={onCancelReview}
          onConfirm={onConfirmOrder}
          isSubmitting={isSubmitting}
          houseName={houseName}
          customerName={customerName}
          slot={selectedSlot}
          neighborhood={neighborhood}
          landmark={landmark}
          phone={phone}
          lines={lines}
          hasCompleteLines={hasCompleteLines}
          totalItemsCount={totalItemsCount}
          subtotalCdf={subtotalCdf}
          deliveryFeeCdf={deliveryFeeCdf}
          totalDue={totalDue}
          usdEquivalentFormatted={usdEquivalentFormatted}
          isEstimating={isEstimating}
          estimateError={estimateError}
        />
      )}
    </>
  );
}
