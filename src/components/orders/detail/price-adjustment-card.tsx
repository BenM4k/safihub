"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertCircle, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import {
  approvePriceAdjustmentAction,
  declinePriceAdjustmentAction,
} from "@/actions/customer-order.actions";
import { formatInteger } from "@/lib/format/locale-format";
import { pickLocalizedName } from "@/lib/catalog-name";
import type { OrderItemRecord } from "@/dal";

interface PriceAdjustmentCardProps {
  orderId: string;
  status: string;
  totalDue: number;
  items: OrderItemRecord[];
  method?: "app" | "tracking_link";
  trackingToken?: string;
}

export function PriceAdjustmentCard({
  orderId,
  status,
  totalDue,
  items,
  method = "app",
  trackingToken,
}: PriceAdjustmentCardProps) {
  const t = useTranslations("orders");
  const tErrors = useTranslations("errors");
  const locale = useLocale();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status !== "price_adjusted") return null;

  const handleApprove = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await approvePriceAdjustmentAction(
        orderId,
        method,
        trackingToken
      );
      if (!res.success) {
        setError(res.error || t("approveAdjustmentError"));
      }
    } catch {
      setError(tErrors("networkError"));
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await declinePriceAdjustmentAction(
        orderId,
        method,
        undefined,
        trackingToken
      );
      if (!res.success) {
        setError(res.error || t("declineAdjustmentError"));
      }
    } catch {
      setError(tErrors("networkError"));
    } finally {
      setLoading(false);
    }
  };

  const discrepancies = items.filter(
    (it) =>
      it.isFlagged ||
      it.status === "returned" ||
      (it.receivedQuantity !== null &&
        it.receivedQuantity !== it.declaredQuantity)
  );

  return (
    <div className="bg-warning/10 rounded-3xl border border-warning/30 p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <AlertCircle
          className="size-5 text-warning shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-xs sm:text-sm space-y-1">
          <p className="font-bold text-heading">{t("priceAdjustmentTitle")}</p>
          <p className="text-muted-foreground leading-relaxed">
            {t("priceAdjustmentDesc", {
              amount: formatInteger(totalDue, locale),
            })}
          </p>
        </div>
      </div>

      {discrepancies.length > 0 && (
        <div className="p-3.5 bg-card rounded-2xl border border-border space-y-1.5 text-xs">
          <span className="font-bold text-heading block">
            {t("discrepanciesTitle")}
          </span>
          {discrepancies.map((it) => {
            const label =
              pickLocalizedName(
                { nameFr: it.itemNameFr, nameSw: it.itemNameSw },
                locale
              ) || t("itemFallback");
            return (
              <div
                key={it.id}
                className="flex justify-between gap-2 text-muted-foreground"
              >
                <span>{label} :</span>
                <span className="font-medium text-foreground text-right">
                  {it.status === "returned"
                    ? t("discrepancyReturned")
                    : t("discrepancyQuantity", {
                        received: it.receivedQuantity ?? it.declaredQuantity,
                        declared: it.declaredQuantity,
                      })}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col sm:flex-row gap-3 pt-1">
        <Button
          type="button"
          variant="primary"
          disabled={loading}
          onClick={handleApprove}
          className="min-h-11 font-bold text-xs sm:text-sm gap-1.5 press"
        >
          {loading ? (
            <Spinner className="size-3.5" aria-label={t("approveAdjustment")} />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          <span>{t("approveAdjustment")}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={loading}
          onClick={handleDecline}
          className="min-h-11 border-warning/40 text-foreground hover:bg-warning/10 text-xs sm:text-sm gap-1.5 press"
        >
          <X className="size-4" aria-hidden="true" />
          <span>{t("declineAdjustment")}</span>
        </Button>
      </div>
    </div>
  );
}
