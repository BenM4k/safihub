"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Clock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pickLocalizedName } from "@/lib/catalog-name";
import { useCartStore, type CartItem } from "@/lib/stores/cart-store";
import type { OrderItemRecord } from "@/dal";
import type { ExpiredOrderSwitchTarget } from "@/services/order/customer-order.service";

interface ExpiredSwitchCardProps {
  order: ExpiredOrderSwitchTarget;
  items: OrderItemRecord[];
}

export function ExpiredSwitchCard({ order, items }: ExpiredSwitchCardProps) {
  const router = useRouter();
  const t = useTranslations("orders");
  const locale = useLocale();
  const restoreCartFromOrder = useCartStore((s) => s.restoreCartFromOrder);

  if (order.status !== "expired") return null;

  const handleSwitchHouse = () => {
    const cartItems: CartItem[] = items.map((i) => ({
      houseItemId: i.houseItemId || i.id,
      serviceId: i.serviceId || "",
      itemId: i.itemId || "",
      fabricId: i.fabricId || "",
      itemName:
        pickLocalizedName({ nameFr: i.itemNameFr, nameSw: i.itemNameSw }, locale) ||
        undefined,
      fabricName:
        pickLocalizedName(
          { nameFr: i.fabricNameFr, nameSw: i.fabricNameSw },
          locale
        ) || undefined,
      serviceName:
        pickLocalizedName(
          { nameFr: i.serviceNameFr, nameSw: i.serviceNameSw },
          locale
        ) || undefined,
      quantity: i.declaredQuantity,
      expectedUnitPrice: i.unitPrice,
    }));

    restoreCartFromOrder(
      order.houseId,
      order.houseName || t("partnerHouseFallback"),
      cartItems
    );
    router.push(`/houses?neighborhoodId=${order.neighborhoodId}`);
  };

  return (
    <div className="bg-warning/10 rounded-3xl border border-warning/30 p-5 sm:p-6 space-y-4 animate-enter">
      <div className="flex items-start gap-3">
        <Clock className="size-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs sm:text-sm">
          <p className="font-bold text-heading">{t("expiredTitle")}</p>
          <p className="text-muted-foreground mt-1 leading-relaxed">
            {t("expiredDesc")}
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="primary"
        onClick={handleSwitchHouse}
        className="w-full sm:w-auto min-h-11 font-bold text-xs sm:text-sm gap-2 press"
      >
        <span>{t("switchHouseButton")}</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
