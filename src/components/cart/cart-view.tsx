"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Store,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useCartHydrated } from "@/lib/stores/use-cart-hydrated";
import { formatCdf, formatInteger } from "@/lib/format/locale-format";
import { useCheckoutEstimate } from "@/components/checkout/use-checkout-estimate";
import { CartSkeleton } from "./cart-skeleton";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function CartView() {
  const t = useTranslations("cart");
  const tErrors = useTranslations("errors");
  const locale = useLocale();
  const router = useRouter();
  const cart = useCartHydrated();

  const estimate = useCheckoutEstimate({
    isHydrated: cart.isHydrated,
    houseId: cart.houseId,
    items: cart.items,
    neighborhoodId: cart.customerNeighborhoodId,
  });

  if (!cart.isHydrated) {
    return <CartSkeleton />;
  }

  const items = cart.items;
  if (items.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[calc(100dvh-14rem)] py-12 px-4 text-center animate-enter">
        <div className="max-w-md w-full p-8 sm:p-10 bg-card rounded-3xl border border-border shadow-xs flex flex-col items-center">
          <div className="size-16 sm:size-20 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mb-5 shadow-2xs">
            <ShoppingBag className="size-8 sm:size-10" aria-hidden="true" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-heading tracking-tight">
            {t("empty")}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2 mb-6 max-w-xs">
            {t("emptyDesc")}
          </p>
          <Button
            asChild
            size="lg"
            variant="primary"
            className="min-h-11 rounded-xl font-bold shadow-sm w-full sm:w-auto px-6 press"
          >
            <Link href="/houses">{t("browseHouses")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const serverPriceByHouseItem = new Map(
    estimate.items.map((line) => [line.houseItemId, line])
  );

  return (
    <div className="w-full max-w-6xl mx-auto py-8 sm:py-10 px-4 sm:px-6 lg:px-8 flex-1 flex flex-col animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-5 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-heading">
            {t("title")}
          </h1>
          {cart.houseName && (
            <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
              <Store className="size-3.5 text-primary shrink-0" aria-hidden="true" />
              <span>{t("houseNotice", { houseName: cart.houseName })}</span>
            </p>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => cart.clearCart()}
          className="min-h-11 text-xs font-semibold text-destructive hover:text-destructive hover:bg-destructive/10 w-fit cursor-pointer press"
        >
          <Trash2 className="size-3.5 mr-1.5" aria-hidden="true" />
          {t("clearCart")}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="divide-y divide-border bg-card rounded-2xl border border-border shadow-2xs overflow-hidden">
            {items.map((item) => {
              const serverLine = serverPriceByHouseItem.get(item.houseItemId);
              const unitPrice = serverLine?.unitPrice;
              const itemTotal = serverLine?.lineTotal;
              return (
                <div
                  key={item.houseItemId}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-heading truncate">
                      {item.itemName || t("itemFallback")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.fabricName || ""}{" "}
                      {item.serviceName ? `• ${item.serviceName}` : ""}
                    </p>
                    <p className="text-xs font-mono font-medium text-primary mt-1">
                      {unitPrice !== undefined ? formatCdf(unitPrice, locale) : "—"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className="flex items-center border border-border rounded-xl overflow-hidden bg-muted/50">
                      <button
                        type="button"
                        onClick={() => cart.updateQuantity(item.houseItemId, -1)}
                        className="min-h-11 min-w-11 flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer press"
                        aria-label={t("decreaseQuantity")}
                      >
                        <Minus className="size-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold font-mono text-foreground">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => cart.updateQuantity(item.houseItemId, 1)}
                        className="min-h-11 min-w-11 flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer press"
                        aria-label={t("increaseQuantity")}
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="w-24 sm:w-28 text-right">
                      <p className="text-xs sm:text-sm font-bold font-mono text-heading">
                        {itemTotal !== undefined ? formatCdf(itemTotal, locale) : "—"}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="p-5 sm:p-6 bg-card rounded-2xl border border-border shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-heading border-b border-border pb-3">
              {t("total")}
            </h2>
            {estimate.error && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertDescription className="flex flex-col gap-2">
                  <span>{estimate.error}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={estimate.retry}
                    className="w-fit min-h-9 gap-1.5 text-xs"
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    <span>{tErrors("retry")}</span>
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{t("subtotal")}</span>
              {estimate.isEstimating ? (
                <span className="h-4 w-24 rounded bg-muted animate-shimmer" />
              ) : estimate.subtotalCdf !== null ? (
                <span className="font-mono font-bold text-heading">
                  {formatCdf(estimate.subtotalCdf, locale)}
                </span>
              ) : (
                <span className="font-mono text-muted-foreground">—</span>
              )}
            </div>
            {!estimate.isEstimating &&
              estimate.itemsSubtotalUsd &&
              estimate.exchangeRateCdfPerUsd && (
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {t("usdEstimateWithRate", {
                      rate: formatInteger(
                        Math.round(estimate.exchangeRateCdfPerUsd),
                        locale
                      ),
                    })}
                  </span>
                  <span className="font-mono">
                    {estimate.itemsSubtotalUsd.formatted}
                  </span>
                </div>
              )}
            <Button
              type="button"
              variant="primary"
              onClick={() => router.push("/checkout")}
              className="w-full mt-4 min-h-12 rounded-xl text-sm font-bold shadow-md gap-2 cursor-pointer press"
            >
              <span>{t("proceedToCheckout")}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
