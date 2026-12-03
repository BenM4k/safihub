"use client";

import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckoutPickupDetails } from "./checkout-pickup-details";
import { CheckoutSummary } from "./checkout-summary";
import { CheckoutHeader } from "./checkout-header";
import { CheckoutModals } from "./checkout-modals";
import { CheckoutSkeleton } from "./checkout-skeleton";
import { EmptyCartView } from "./empty-cart-view";
import { useCheckoutForm } from "./use-checkout-form";
import type { CustomerAddressRecord, NeighborhoodRecord } from "@/dal";

interface CheckoutFormProps {
  user?: {
    id: string;
    name: string;
    email: string;
    contactPhone?: string | null;
  } | null;
  savedAddresses: CustomerAddressRecord[];
  neighborhoods: NeighborhoodRecord[];
}

export function CheckoutForm({
  user,
  savedAddresses,
  neighborhoods,
}: CheckoutFormProps) {
  const {
    cart,
    selectedSlot,
    selectSlot,
    priceChangeDetails,
    clearPriceChange,
    handleAcceptPriceChange,
    addressState,
    slotState,
    estimate,
    phoneMatch,
    submitState,
    totalItemsCount,
    reviewLines,
    hasCompleteLines,
    reviewCustomerName,
    selectedNeighborhood,
  } = useCheckoutForm({ user, savedAddresses, neighborhoods });

  if (!cart.isHydrated) return <CheckoutSkeleton />;
  if (cart.items.length === 0) return <EmptyCartView />;

  return (
    <form
      onSubmit={submitState.requestReview}
      className="max-w-6xl mx-auto w-full space-y-6 flex-1 flex flex-col animate-enter"
    >
      <CheckoutModals
        priceChangeDetails={priceChangeDetails}
        onConfirmPriceChange={handleAcceptPriceChange}
        onCancelPriceChange={clearPriceChange}
        isReviewOpen={submitState.isReviewOpen}
        onCancelReview={submitState.closeReview}
        onConfirmOrder={submitState.confirmOrder}
        isSubmitting={submitState.isSubmitting}
        houseName={cart.houseName || ""}
        customerName={reviewCustomerName}
        selectedSlot={selectedSlot}
        neighborhood={selectedNeighborhood}
        landmark={addressState.landmark}
        phone={addressState.phone}
        lines={reviewLines}
        hasCompleteLines={hasCompleteLines}
        totalItemsCount={totalItemsCount}
        subtotalCdf={estimate.subtotalCdf}
        deliveryFeeCdf={estimate.deliveryFeeCdf}
        totalDue={estimate.totalDue}
        usdEquivalentFormatted={estimate.usdEquivalent?.formatted ?? null}
        isEstimating={estimate.isEstimating}
        estimateError={estimate.error}
      />

      <CheckoutHeader houseName={cart.houseName || ""} />

      {submitState.serverError && (
        <Alert variant="destructive" className="animate-enter">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{submitState.serverError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <CheckoutPickupDetails
          serverSlots={slotState.slots}
          isSlotsLoading={slotState.isLoading}
          bukavuTodayDate={slotState.bukavuTodayDate}
          bukavuTomorrowDate={slotState.bukavuTomorrowDate}
          slotsReason={slotState.reason}
          neighborhoodId={addressState.neighborhoodId}
          selectedSlot={selectedSlot}
          onSelectSlot={selectSlot}
          nextProposedSlot={slotState.nextProposedSlot}
          onAcceptProposedSlot={selectSlot}
          savedAddresses={savedAddresses}
          neighborhoods={neighborhoods}
          selectedAddressId={addressState.selectedAddressId}
          onSelectSavedAddress={addressState.handleSelectSavedAddress}
          onChangeNeighborhood={addressState.handleChangeNeighborhood}
          landmark={addressState.landmark}
          onChangeLandmark={addressState.handleChangeLandmark}
          phone={addressState.phone}
          onChangePhone={addressState.handleChangePhone}
          customerName={addressState.customerName}
          onChangeCustomerName={addressState.setCustomerName}
          isGuest={!user}
          phoneMatch={phoneMatch}
        />

        <CheckoutSummary
          totalItemsCount={totalItemsCount}
          subtotalCdf={estimate.subtotalCdf}
          deliveryFeeCdf={estimate.deliveryFeeCdf}
          totalDue={estimate.totalDue}
          usdEquivalentFormatted={estimate.usdEquivalent?.formatted ?? null}
          isEstimating={estimate.isEstimating}
          estimateError={estimate.error}
          onRetryEstimate={estimate.retry}
          isSubmitting={submitState.isSubmitting}
        />
      </div>
    </form>
  );
}
