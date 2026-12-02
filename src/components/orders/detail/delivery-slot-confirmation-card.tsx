"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Sparkles, Calendar, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { confirmDeliverySlotAction } from "@/actions/customer-order.actions";
import {
  formatBukavuDateTime,
  formatBukavuTime,
} from "@/lib/format/locale-format";

interface DeliverySlotConfirmationCardProps {
  orderId: string;
  status: string;
  deliverySlotStart: Date | null;
  deliverySlotEnd: Date | null;
  method?: "app" | "tracking_link";
  trackingToken?: string;
}

export function DeliverySlotConfirmationCard({
  orderId,
  status,
  deliverySlotStart,
  deliverySlotEnd,
  method = "app",
  trackingToken,
}: DeliverySlotConfirmationCardProps) {
  const t = useTranslations("orders");
  const tErrors = useTranslations("errors");
  const locale = useLocale();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status !== "ready") return null;

  const handleConfirm = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await confirmDeliverySlotAction(
        orderId,
        method,
        trackingToken
      );
      if (!res.success) {
        setError(res.error || t("confirmSlotError"));
      }
    } catch {
      setError(tErrors("networkError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-primary/10 rounded-3xl border border-primary/20 p-5 sm:p-6 text-foreground space-y-4">
      <div className="flex items-start gap-3">
        <Sparkles
          className="size-5 text-primary shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-xs sm:text-sm space-y-1">
          <p className="font-bold text-heading">{t("readyForDeliveryTitle")}</p>
          <p className="text-muted-foreground leading-relaxed">
            {t("readyForDeliveryDesc")}
          </p>
        </div>
      </div>

      <div className="p-3.5 bg-card rounded-2xl border border-border flex items-center gap-3">
        <Calendar
          className="size-5 text-primary shrink-0"
          aria-hidden="true"
        />
        <div className="text-xs">
          <span className="font-bold text-foreground block">
            {t("proposedSlotLabel")}
          </span>
          <span className="text-primary font-black text-sm">
            {deliverySlotStart ? (
              <>
                {formatBukavuDateTime(deliverySlotStart, locale)}
                {deliverySlotEnd &&
                  ` — ${formatBukavuTime(deliverySlotEnd, locale)}`}
              </>
            ) : (
              t("defaultDeliverySlotFallback")
            )}
          </span>
        </div>
      </div>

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
          onClick={handleConfirm}
          className="min-h-11 font-bold text-xs sm:text-sm gap-1.5 press"
        >
          {loading ? (
            <Spinner className="size-3.5" aria-label={t("confirmSlot")} />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          <span>{t("confirmSlot")}</span>
        </Button>
      </div>
    </div>
  );
}
