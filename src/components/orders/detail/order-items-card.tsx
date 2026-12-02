import { getLocale, getTranslations } from "next-intl/server";
import { Shirt, CheckCircle2, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCdf } from "@/lib/format/locale-format";
import { pickLocalizedName } from "@/lib/catalog-name";
import type { OrderItemRecord } from "@/dal";

interface OrderItemsCardProps {
  items: OrderItemRecord[];
  currency: string;
  itemsTotal: number;
  deliveryFee: number;
  totalDue: number;
}

export async function OrderItemsCard({
  items,
  itemsTotal,
  deliveryFee,
  totalDue,
}: OrderItemsCardProps) {
  const [t, locale] = await Promise.all([
    getTranslations("orders"),
    getLocale(),
  ]);

  return (
    <div className="bg-card rounded-3xl border border-border p-6 sm:p-7 shadow-xs space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <h2 className="text-base font-bold text-heading flex items-center gap-2">
          <Shirt className="size-4 text-primary" aria-hidden="true" />
          <span>{t("itemsCardTitle", { count: items.length })}</span>
        </h2>
      </div>

      <div className="divide-y divide-border">
        {items.map((item) => {
          const qty =
            item.receivedQuantity ?? item.pickupQuantity ?? item.declaredQuantity;
          const lineTotal = item.unitPrice * qty;
          const isReturned = item.status === "returned";

          const itemLabel =
            pickLocalizedName(
              { nameFr: item.itemNameFr, nameSw: item.itemNameSw },
              locale
            ) ||
            item.customLabel ||
            t("itemFallback");

          const serviceLabel = pickLocalizedName(
            { nameFr: item.serviceNameFr, nameSw: item.serviceNameSw },
            locale
          );
          const fabricLabel = pickLocalizedName(
            { nameFr: item.fabricNameFr, nameSw: item.fabricNameSw },
            locale
          );

          return (
            <div
              key={item.id}
              className="py-3 flex items-start justify-between gap-4"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-bold text-heading">{itemLabel}</p>
                  {isReturned ? (
                    <Badge
                      variant="outline"
                      className="bg-destructive/10 text-destructive border-destructive/25 text-[10px] font-bold"
                    >
                      <RotateCcw className="size-3 mr-1" aria-hidden="true" />
                      {t("itemReturnedBadge")}
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="bg-success/10 text-success border-success/25 text-[10px]"
                    >
                      <CheckCircle2 className="size-3 mr-1" aria-hidden="true" />
                      {t("itemAcceptedBadge")}
                    </Badge>
                  )}
                </div>

                {(serviceLabel || fabricLabel) && (
                  <p className="text-xs text-muted-foreground">
                    {[serviceLabel, fabricLabel].filter(Boolean).join(" · ")}
                  </p>
                )}

                <p className="text-xs text-muted-foreground">
                  {t("declaredQuantity", { count: item.declaredQuantity })}
                  {item.receivedQuantity !== null &&
                    item.receivedQuantity !== item.declaredQuantity && (
                      <span className="text-warning font-semibold ml-2">
                        {t("receivedQuantity", {
                          count: item.receivedQuantity,
                        })}
                      </span>
                    )}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="text-sm font-bold font-mono text-heading">
                  {formatCdf(isReturned ? 0 : lineTotal, locale)}
                </p>
                <p className="text-xs font-mono text-muted-foreground">
                  {formatCdf(item.unitPrice, locale)} × {qty}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-4 border-t border-border space-y-2 text-xs">
        <div className="flex justify-between text-muted-foreground">
          <span>{t("itemsSubtotalLabel")}</span>
          <span className="font-mono font-semibold text-heading">
            {formatCdf(itemsTotal, locale)}
          </span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>{t("deliveryFeeLabel")}</span>
          <span className="font-mono font-semibold text-heading">
            {formatCdf(deliveryFee, locale)}
          </span>
        </div>
        <div className="flex justify-between text-sm font-black text-heading pt-2 border-t border-border">
          <span>{t("totalLabel")}</span>
          <span className="font-mono">{formatCdf(totalDue, locale)}</span>
        </div>
      </div>
    </div>
  );
}
