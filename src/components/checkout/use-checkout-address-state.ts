"use client";

import { useState } from "react";
import type { CustomerAddressRecord, NeighborhoodRecord } from "@/dal";

interface CheckoutUserSummary {
  id: string;
  name: string;
  email: string;
  contactPhone?: string | null;
}

interface UseCheckoutAddressStateParams {
  user?: CheckoutUserSummary | null;
  savedAddresses: CustomerAddressRecord[];
  neighborhoods: NeighborhoodRecord[];
  isHydrated: boolean;
  cartNeighborhoodId: string | null;
  onSyncCartNeighborhood: (id: string | null) => void;
  onResetSlot: () => void;
}

/**
 * Manages checkout address, neighborhood, phone, landmark, and guest name state,
 * prioritizing hydrated cart neighborhood selection and served saved addresses.
 */
export function useCheckoutAddressState({
  user,
  savedAddresses,
  neighborhoods,
  isHydrated,
  cartNeighborhoodId,
  onSyncCartNeighborhood,
  onResetSlot,
}: UseCheckoutAddressStateParams) {
  const defaultAddr =
    savedAddresses.find((a) => a.isDefault) || savedAddresses[0];

  const [overrideNeighborhoodId, setOverrideNeighborhoodId] = useState<
    string | null
  >(null);
  const [overrideAddressId, setOverrideAddressId] = useState<
    string | null | undefined
  >(undefined);
  const [overrideLandmark, setOverrideLandmark] = useState<string | null>(null);
  const [overridePhone, setOverridePhone] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState<string>(user?.name || "");

  const isServedNeighborhood = (id: string | null | undefined): boolean =>
    Boolean(
      id && neighborhoods.some((n) => n.id === id && n.status === "served")
    );

  const preselectedNeighborhoodId =
    isHydrated && isServedNeighborhood(cartNeighborhoodId)
      ? cartNeighborhoodId
      : null;

  const initialAddress = preselectedNeighborhoodId
    ? (savedAddresses.find(
        (a) => a.neighborhoodId === preselectedNeighborhoodId
      ) ?? null)
    : isServedNeighborhood(defaultAddr?.neighborhoodId)
      ? (defaultAddr ?? null)
      : null;

  const neighborhoodId =
    overrideNeighborhoodId ??
    preselectedNeighborhoodId ??
    initialAddress?.neighborhoodId ??
    "";

  const selectedAddressId =
    overrideAddressId !== undefined
      ? overrideAddressId
      : (initialAddress?.id ?? null);

  const landmark = overrideLandmark ?? initialAddress?.landmark ?? "";
  const phone =
    overridePhone ?? initialAddress?.phone ?? user?.contactPhone ?? "";

  const handleSelectSavedAddress = (addr: CustomerAddressRecord) => {
    if (!isServedNeighborhood(addr.neighborhoodId)) return;
    setOverrideAddressId(addr.id);
    setOverrideNeighborhoodId(addr.neighborhoodId);
    onSyncCartNeighborhood(addr.neighborhoodId);
    setOverrideLandmark(addr.landmark);
    setOverridePhone(addr.phone);
    onResetSlot();
  };

  const handleChangeNeighborhood = (id: string) => {
    setOverrideNeighborhoodId(id);
    onSyncCartNeighborhood(id || null);
    setOverrideAddressId(null);
    onResetSlot();
  };

  const handleChangeLandmark = (val: string) => {
    setOverrideLandmark(val);
    setOverrideAddressId(null);
  };

  const handleChangePhone = (val: string) => {
    setOverridePhone(val);
    setOverrideAddressId(null);
  };

  return {
    neighborhoodId,
    selectedAddressId,
    landmark,
    phone,
    customerName,
    setCustomerName,
    handleSelectSavedAddress,
    handleChangeNeighborhood,
    handleChangeLandmark,
    handleChangePhone,
  };
}
