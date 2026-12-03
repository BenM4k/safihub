"use client";

import { useState } from "react";
import { usePickupSlots } from "./use-pickup-slots";
import { useCheckoutEstimate } from "./use-checkout-estimate";
import { useCheckoutSubmit } from "./use-checkout-submit";
import { useCheckoutAddressState } from "./use-checkout-address-state";
import { usePhoneAccountLookup } from "./use-phone-account-lookup";
import { buildReviewLines } from "./build-review-lines";
import { useCartHydrated } from "@/lib/stores/use-cart-hydrated";
import type { CustomerAddressRecord, NeighborhoodRecord } from "@/dal";
import type { TimeSlot } from "@/services/availability";

interface UseCheckoutFormParams {
  user?: {
    id: string;
    name: string;
    email: string;
    contactPhone?: string | null;
  } | null;
  savedAddresses: CustomerAddressRecord[];
  neighborhoods: NeighborhoodRecord[];
}

/**
 * Orchestrates checkout state: cart hydration, address, slots, estimate, phone lookup, and submission.
 */
export function useCheckoutForm({
  user,
  savedAddresses,
  neighborhoods,
}: UseCheckoutFormParams) {
  const cart = useCartHydrated();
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

  const slotState = usePickupSlots(cart.houseId, addressState.neighborhoodId);
  const estimate = useCheckoutEstimate({
    isHydrated: cart.isHydrated,
    houseId: cart.houseId,
    items: cart.items,
    neighborhoodId: addressState.neighborhoodId,
  });

  const phoneMatch = usePhoneAccountLookup(addressState.phone, !user);
  const effectiveCustomerName =
    phoneMatch.status === "matched" ? "" : addressState.customerName;

  const submitState = useCheckoutSubmit({
    idempotencyKey,
    cart,
    neighborhoodId: addressState.neighborhoodId,
    landmark: addressState.landmark,
    phone: addressState.phone,
    customerName: effectiveCustomerName,
    selectedSlot,
    user,
    setNextProposedSlot: slotState.setNextProposedSlot,
    setPriceChangeDetails,
  });

  const handleAcceptPriceChange = () => {
    if (priceChangeDetails && typeof priceChangeDetails.newPrice === "number") {
      cart.updateExpectedUnitPrice(
        priceChangeDetails.serviceId as string,
        priceChangeDetails.itemId as string,
        priceChangeDetails.fabricId as string,
        priceChangeDetails.newPrice
      );
    }
    setPriceChangeDetails(null);
    submitState.setServerError(null);
  };

  const selectSlot = (slot: TimeSlot) => {
    setSelectedSlot(slot);
    slotState.setNextProposedSlot(null);
  };

  const totalItemsCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const { lines: reviewLines, isComplete: hasCompleteLines } = buildReviewLines(
    cart.items,
    estimate.items
  );
  const reviewCustomerName =
    user?.name ??
    (phoneMatch.status === "matched"
      ? (phoneMatch.firstName ?? "")
      : addressState.customerName.trim());
  const selectedNeighborhood = neighborhoods.find(
    (n) => n.id === addressState.neighborhoodId
  );

  return {
    cart,
    selectedSlot,
    selectSlot,
    priceChangeDetails,
    clearPriceChange: () => setPriceChangeDetails(null),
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
  };
}
