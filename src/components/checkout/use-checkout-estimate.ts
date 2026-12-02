"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { getCartEstimateAction } from "@/actions/customer-order.actions";
import type { CartLineItemInput } from "@/services/order/validation";
import type { CartEstimateResult } from "@/services/order";

interface UseCheckoutEstimateParams {
  isHydrated: boolean;
  houseId: string | null | undefined;
  items: CartLineItemInput[];
  neighborhoodId?: string | null;
}

interface SettledEstimateState {
  key: string;
  data: CartEstimateResult | null;
  error: string | null;
}

export function useCheckoutEstimate({
  isHydrated,
  houseId,
  items,
  neighborhoodId,
}: UseCheckoutEstimateParams) {
  const tErrors = useTranslations("errors");
  const [settled, setSettled] = useState<SettledEstimateState | null>(null);
  const [attempt, setAttempt] = useState(0);

  const requestKey = useMemo(
    () =>
      JSON.stringify({
        attempt,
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
    [attempt, houseId, neighborhoodId, items]
  );

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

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
        if (!isMounted) return;
        if (res.success && res.data) {
          setSettled({ key: requestKey, data: res.data, error: null });
        } else {
          setSettled({
            key: requestKey,
            data: null,
            error: res.error || tErrors("generic"),
          });
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setSettled({
          key: requestKey,
          data: null,
          error: tErrors("networkError"),
        });
      });

    return () => {
      isMounted = false;
    };
  }, [isHydrated, houseId, items, neighborhoodId, requestKey, tErrors]);

  const shouldFetch = Boolean(isHydrated && houseId && items.length > 0);
  const matchesKey = shouldFetch && settled !== null && settled.key === requestKey;
  const activeData = matchesKey ? settled.data : null;
  const error = matchesKey ? settled.error : null;
  const isEstimating = shouldFetch && !matchesKey;

  return {
    estimate: activeData,
    items: activeData?.items ?? [],
    subtotalCdf: activeData?.itemsTotal ?? null,
    deliveryFeeCdf: activeData?.deliveryFee ?? null,
    totalDue: activeData?.totalDue ?? null,
    exchangeRateCdfPerUsd: activeData?.exchangeRateCdfPerUsd ?? null,
    itemsSubtotalUsd: activeData?.itemsSubtotalUsd ?? null,
    usdEquivalent: activeData?.usdEquivalent ?? null,
    minimumOrderMet: activeData?.minimumOrderMet ?? true,
    minimumOrderAmount: activeData?.minimumOrderAmount ?? 0,
    missingAmount: activeData?.missingAmount ?? 0,
    priceChanges: activeData?.priceChanges ?? [],
    isEstimating,
    hasEstimate: activeData !== null,
    error,
    retry,
  };
}
