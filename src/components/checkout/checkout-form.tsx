"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckoutPickupDetails } from "./checkout-pickup-details";
import { CheckoutSummary } from "./checkout-summary";
import { CheckoutHeader } from "./checkout-header";
import { CheckoutSkeleton } from "./checkout-skeleton";
import { EmptyCartView } from "./empty-cart-view";
import { usePickupSlots } from "./use-pickup-slots";
import { useCheckoutEstimate } from "./use-checkout-estimate";
import { useCheckoutSubmit } from "./use-checkout-submit";
import { useCheckoutAddressState } from "./use-checkout-address-state";
import { useCartHydrated } from "@/lib/stores/use-cart-hydrated";
import type { CustomerAddressRecord, NeighborhoodRecord } from "@/dal";
import type { TimeSlot } from "@/services/availability";

const PriceChangeModal = dynamic(
  () => import("./price-change-modal").then((m) => m.PriceChangeModal),
  { ssr: false }
);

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
  const cart = useCartHydrated();

  // Mint idempotency key once per checkout view (AC 3)
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [priceChangeDetails, setPriceChangeDetails] = useState<Record<
    string,
    unknown
  > | null>(null);

  const addressState = useCheckoutAddressState({
    user,
    savedAddresses,
    neighborhoods,
    isHydrated: cart.isHydrated,
    cartNeighborhoodId: cart.customerNeighborhoodId,
    onSyncCartNeighborhood: cart.setCustomerNeighborhoodId,
    onResetSlot: () => setSelectedSlot(null),
  });

  // Server-side pickup slots (AC 1, AC 20)
  const {
    slots: serverSlots,
    nextProposedSlot,
    bukavuTodayDate,
    bukavuTomorrowDate,
    setNextProposedSlot,
    isLoading: isSlotsLoading,
    reason: slotsReason,
  } = usePickupSlots(cart.houseId, addressState.neighborhoodId);

  // Server-side cart totals and delivery fee estimate
  const {
    subtotalCdf,
    deliveryFeeCdf,
    totalDue,
    usdEquivalent,
    isEstimating,
    error: estimateError,
    retry: retryEstimate,
  } = useCheckoutEstimate({
    isHydrated: cart.isHydrated,
    houseId: cart.houseId,
    items: cart.items,
    neighborhoodId: addressState.neighborhoodId,
  });

  const { isSubmitting, serverError, setServerError, submitOrder } =
    useCheckoutSubmit({
      idempotencyKey,
      cart,
      neighborhoodId: addressState.neighborhoodId,
      landmark: addressState.landmark,
      phone: addressState.phone,
      customerName: addressState.customerName,
      selectedSlot,
      user,
      setNextProposedSlot,
      setPriceChangeDetails,
    });

  const handleAcceptPriceChange = () => {
    if (priceChangeDetails && typeof priceChangeDetails.newPrice === "number") {
      const sId = priceChangeDetails.serviceId as string;
      const itId = priceChangeDetails.itemId as string;
      const fId = priceChangeDetails.fabricId as string;
      cart.updateExpectedUnitPrice(sId, itId, fId, priceChangeDetails.newPrice);
    }
    setPriceChangeDetails(null);
    setServerError(null);
  };

  if (!cart.isHydrated) return <CheckoutSkeleton />;
  if (cart.items.length === 0) return <EmptyCartView />;

  const totalItemsCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <form
      onSubmit={submitOrder}
      className="max-w-6xl mx-auto w-full space-y-6 flex-1 flex flex-col animate-enter"
    >
      {priceChangeDetails && (
        <PriceChangeModal
          isOpen={Boolean(priceChangeDetails)}
          details={priceChangeDetails}
          onConfirm={handleAcceptPriceChange}
          onCancel={() => setPriceChangeDetails(null)}
        />
      )}

      <CheckoutHeader houseName={cart.houseName || ""} />

      {serverError && (
        <Alert variant="destructive" className="animate-enter">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <CheckoutPickupDetails
          serverSlots={serverSlots}
          isSlotsLoading={isSlotsLoading}
          bukavuTodayDate={bukavuTodayDate}
          bukavuTomorrowDate={bukavuTomorrowDate}
          slotsReason={slotsReason}
          neighborhoodId={addressState.neighborhoodId}
          selectedSlot={selectedSlot}
          onSelectSlot={(slot) => {
            setSelectedSlot(slot);
            setNextProposedSlot(null);
          }}
          nextProposedSlot={nextProposedSlot}
          onAcceptProposedSlot={(slot) => {
            setSelectedSlot(slot);
            setNextProposedSlot(null);
          }}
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
        />

        <CheckoutSummary
          totalItemsCount={totalItemsCount}
          subtotalCdf={subtotalCdf}
          deliveryFeeCdf={deliveryFeeCdf}
          totalDue={totalDue}
          usdEquivalentFormatted={usdEquivalent?.formatted ?? null}
          isEstimating={isEstimating}
          estimateError={estimateError}
          onRetryEstimate={retryEstimate}
          isSubmitting={isSubmitting}
        />
      </div>
    </form>
  );
}
