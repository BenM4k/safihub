import { getLocale, getTranslations } from "next-intl/server";
import { Building2, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  formatBukavuDateTime,
  formatCdf,
} from "@/lib/format/locale-format";
import { getOrderStatusMeta } from "@/components/orders/order-status-badge";
import type {
  CustomerOrderView,
  GuestTrackingView,
} from "@/services/order/customer-order.service";

interface OrderHeaderProps {
  order: CustomerOrderView | GuestTrackingView;
}

export async function OrderHeader({ order }: OrderHeaderProps) {
  const [t, locale] = await Promise.all([
    getTranslations("orders"),
    getLocale(),
  ]);

  const statusMeta = getOrderStatusMeta(order.status);
  const statusLabel = statusMeta
    ? t(`statuses.${statusMeta.key}`)
    : order.status;

  return (
    <div className="bg-card rounded-3xl border border-border p-6 sm:p-7 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-heading tracking-tight">
              {t("orderHeading", { code: order.code })}
            </h1>
            <Badge
              variant="outline"
              className={`font-bold px-2.5 py-0.5 ${
                statusMeta?.className ??
                "bg-muted text-muted-foreground border-border"
              }`}
            >
              {statusLabel}
            </Badge>
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs sm:text-sm text-muted-foreground">
            <Calendar
              className="size-4 text-muted-foreground/70 shrink-0"
              aria-hidden="true"
            />
            <span>
              {t("placedAt", {
                date: formatBukavuDateTime(order.createdAt, locale),
              })}
            </span>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
            {t("totalDueLabel")}
          </span>
          <span className="text-2xl sm:text-3xl font-black font-mono text-heading">
            {formatCdf(order.totalDue, locale)}
          </span>
          <span className="text-xs text-muted-foreground block mt-0.5">
            {t("cashOnDeliveryHint")}
          </span>
        </div>
      </div>

      <div className="pt-5">
        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-muted/50 border border-border">
          <Building2
            className="size-5 text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-xs">
            <span className="text-muted-foreground font-medium block">
              {t("laundryHouseLabel")}
            </span>
            <span className="font-bold text-heading text-sm block">
              {order.houseName || t("partnerHouseFallback")}
            </span>
            {order.neighborhoodName && (
              <span className="text-muted-foreground block mt-0.5">
                {order.neighborhoodName}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
