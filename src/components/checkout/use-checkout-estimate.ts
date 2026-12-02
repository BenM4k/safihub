"use client";

import { useEffect, useMemo, useState } from "react";
import { getCartEstimateAction } from "@/actions/customer-order.actions";
import type { CartLineItemInput } from "@/services/order/validation";
import type { CartEstimateResult } from "@/services/order";

interface UseCheckoutEstimateParams {
  isHydrated: boolean;
  houseId: string | null | undefined;
  items: CartLineItemInput[];
  neighborhoodId?: string | null;
}

interface EstimateState {
  key: string;
  data: CartEstimateResult;
}

export function useCheckoutEstimate({
  isHydrated,
  houseId,
  items,
  neighborhoodId,
}: UseCheckoutEstimateParams) {
  const [state, setState] = useState<EstimateState | null>(null);

  const requestKey = useMemo(
    () =>
      JSON.stringify({
        houseId: houseId ?? "",
        neighborhoodId: neighborhoodId ?? "",
        items: items.map((i) => ({
          s: i.serviceId,
          i: i.itemId,
          f: i.fabricId,
          q: i.quantity,
          p: i.expectedUnitPrice ?? null,
        })),
      }),
    [houseId, neighborhoodId, items]
  );

  useEffect(() => {
    if (!isHydrated || !houseId || items.length === 0) return;

    let isMounted = true;

    getCartEstimateAction(
      houseId,
      items.map((i) => ({
        houseItemId: i.houseItemId,
        serviceId: i.serviceId,
        itemId: i.itemId,
        fabricId: i.fabricId,
        quantity: i.quantity,
        expectedUnitPrice: i.expectedUnitPrice,
      })),
      neighborhoodId || undefined
    )
      .then((res) => {
        if (isMounted && res.success && res.data) {
          setState({ key: requestKey, data: res.data });
        }
      })
      .catch(() => {
        // Keep last valid server estimate on transient 3G network hiccup
      });

    return () => {
      isMounted = false;
    };
  }, [isHydrated, houseId, items, neighborhoodId, requestKey]);

  const activeData =
    isHydrated && houseId && items.length > 0 && state !== null
      ? state.data
      : null;

  const isEstimating = Boolean(
    isHydrated &&
      houseId &&
      items.length > 0 &&
      state?.key !== requestKey
  );

  return {
    items: activeData?.items ?? [],
    subtotalCdf: activeData?.itemsTotal ?? 0,
    deliveryFeeCdf: activeData?.deliveryFee ?? 0,
    totalDue: activeData?.totalDue ?? 0,
    exchangeRateCdfPerUsd: activeData?.exchangeRateCdfPerUsd ?? null,
    itemsSubtotalUsd: activeData?.itemsSubtotalUsd ?? null,
    usdEquivalent: activeData?.usdEquivalent ?? null,
    minimumOrderMet: activeData?.minimumOrderMet ?? true,
    minimumOrderAmount: activeData?.minimumOrderAmount ?? 0,
    missingAmount: activeData?.missingAmount ?? 0,
    priceChanges: activeData?.priceChanges ?? [],
    isEstimating,
    hasEstimate: activeData !== null,
  };
}
