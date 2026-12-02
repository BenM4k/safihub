"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Calendar, Store, Clock, RotateCcw } from "lucide-react";
import type { OrderListItemRecord } from "@/dal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { reorderPastOrderAction } from "@/actions/customer-order.actions";
import { formatReorderErrorMessage } from "@/components/orders/reorder-error";
import { getOrderStatusMeta } from "@/components/orders/order-status-badge";
import {
  formatBukavuDateTime,
  formatBukavuTime,
  formatCdf,
} from "@/lib/format/locale-format";
import { useCartStore } from "@/lib/stores/cart-store";
import { cn } from "@/lib/utils";

export function OrderListCard({
  order,
  isPast,
}: {
  order: OrderListItemRecord;
  isPast?: boolean;
}) {
  const router = useRouter();
  const t = useTranslations("orders");
  const locale = useLocale();
  const [isReordering, setIsReordering] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const restoreCartFromOrder = useCartStore((s) => s.restoreCartFromOrder);
  const setCustomerNeighborhoodId = useCartStore(
    (s) => s.setCustomerNeighborhoodId
  );

  const statusMeta = getOrderStatusMeta(order.status);
  const statusLabel = statusMeta
    ? t(`statuses.${statusMeta.key}`)
    : order.status;

  const handleReorder = async () => {
    setIsReordering(true);
    setErrorMessage(null);

    try {
      const res = await reorderPastOrderAction(order.id);
      if (!res.success || !res.data) {
        setErrorMessage(
          formatReorderErrorMessage(res.errorCode || res.error, t)
        );
        return;
      }

      restoreCartFromOrder(
        res.data.houseId,
        res.data.houseName,
        res.data.items
      );
      setCustomerNeighborhoodId(res.data.neighborhoodId);
      router.push("/cart");
    } catch {
      setErrorMessage(t("orderAgainGenericError"));
    } finally {
      setIsReordering(false);
    }
  };

  return (
    <div className="p-5 bg-card rounded-2xl border border-border card-interactive">
      <Link href={`/orders/${order.id}`} className="block group">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-black text-heading group-hover:text-primary transition">
              {order.code}
            </span>
            <Badge
              variant="outline"
              className={
                statusMeta?.className ??
                "bg-muted text-muted-foreground border-border"
              }
            >
              {statusLabel}
            </Badge>
          </div>

          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Calendar
              className="size-3 text-muted-foreground/70"
              aria-hidden="true"
            />
            <span>{formatBukavuDateTime(order.createdAt, locale)}</span>
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border text-xs">
          <div className="space-y-1">
            <p className="text-foreground font-bold flex items-center gap-1.5">
              <Store
                className="size-3.5 text-muted-foreground/70 shrink-0"
                aria-hidden="true"
              />
              <span>{order.houseName || t("partnerHouseFallback")}</span>
              {order.neighborhoodName && (
                <span className="font-normal text-muted-foreground">
                  · {order.neighborhoodName}
                </span>
              )}
            </p>
            <p className="text-muted-foreground flex items-center gap-1.5">
              <Clock
                className="size-3.5 text-muted-foreground/70 shrink-0"
                aria-hidden="true"
              />
              <span>
                {t("pickupAt", {
                  time: formatBukavuTime(order.pickupSlotStart, locale),
                })}
              </span>
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 flex-wrap">
            <span className="text-base font-black font-mono text-heading">
              {formatCdf(order.totalDue, locale)}
            </span>

            <div className="size-9 rounded-xl bg-muted flex items-center justify-center text-muted-foreground group-hover:text-primary group-hover:bg-primary/10 transition">
              <ArrowRight
                className="size-4 group-hover:translate-x-0.5 transition"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </Link>

      {isPast && (
        <div className="flex items-center justify-end pt-3 mt-3 border-t border-border">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReorder}
            disabled={isReordering}
            className="min-h-11 gap-1.5 text-xs font-semibold text-primary border-primary/25 hover:bg-primary/10 press"
          >
            <RotateCcw
              className={cn("size-3.5", isReordering && "animate-spin")}
              aria-hidden="true"
            />
            <span>
              {isReordering ? t("orderAgainLoading") : t("orderAgain")}
            </span>
          </Button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-2.5 p-2.5 rounded-xl bg-destructive/10 text-destructive text-xs font-medium border border-destructive/25"
        >
          {errorMessage}
        </div>
      )}
    </div>
  );
}
