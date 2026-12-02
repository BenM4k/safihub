"use client";

import { useMemo } from "react";
import { useLocale } from "next-intl";
import type { NeighborhoodOption } from "./pressing-delivery-selector";
import type { CustomerHouseCatalogueItem, NeighborhoodRecord } from "@/dal";
import type { useCartHydrated } from "@/lib/stores/use-cart-hydrated";
import { pickLocalizedName } from "@/lib/catalog-name";

export function useHouseCatalogue(
  houseId: string,
  houseName: string,
  neighborhoods: NeighborhoodRecord[],
  zoneFees: Record<string, number>,
  coveredNeighborhoodIds: string[],
  cart: ReturnType<typeof useCartHydrated>
) {
  const locale = useLocale();

  const neighborhoodOptions: NeighborhoodOption[] = useMemo(() => {
    const coveredSet = new Set(coveredNeighborhoodIds);
    return neighborhoods.map((n) => {
      const serverFee = zoneFees[n.zoneId];
      const hasServerFee = typeof serverFee === "number";
      const isHouseCovered =
        coveredSet.size === 0 || coveredSet.has(n.id);
      const isServed = n.status === "served" && isHouseCovered && hasServerFee;
      return {
        id: n.id,
        name: n.name,
        zoneId: n.zoneId,
        isServed,
        deliveryFeeCdf: isServed ? serverFee : null,
      };
    });
  }, [neighborhoods, zoneFees, coveredNeighborhoodIds]);

  const selectedNeighborhood = neighborhoodOptions.find(
    (n) => n.id === cart.customerNeighborhoodId
  );

  const handleUpdateQuantity = (
    item: CustomerHouseCatalogueItem,
    delta: number
  ) => {
    if (delta > 0) {
      cart.addItem(houseId, houseName, {
        houseItemId: item.houseItemId,
        serviceId: item.serviceId,
        itemId: item.itemId,
        fabricId: item.fabricId,
        itemName: pickLocalizedName(
          { nameFr: item.itemNameFr, nameSw: item.itemNameSw },
          locale
        ),
        fabricName: pickLocalizedName(
          { nameFr: item.fabricNameFr, nameSw: item.fabricNameSw },
          locale
        ),
        serviceName: pickLocalizedName(
          { nameFr: item.serviceNameFr, nameSw: item.serviceNameSw },
          locale
        ),
        expectedUnitPrice: item.priceCdf,
        quantity: delta,
      });
    } else {
      cart.updateQuantity(item.houseItemId, delta);
    }
  };

  return {
    neighborhoodOptions,
    selectedNeighborhood,
    handleUpdateQuantity,
  };
}
