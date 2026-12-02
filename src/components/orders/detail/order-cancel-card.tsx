"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { cancelOrderAction } from "@/actions/customer-order.actions";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";

interface OrderCancelCardProps {
  orderId: string;
  status: string;
}

export function OrderCancelCard({ orderId, status }: OrderCancelCardProps) {
  const t = useTranslations("orders");
  const tErrors = useTranslations("errors");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  if (status !== "created") return null;

  const handleCancel = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await cancelOrderAction(orderId);
      if (!res.success) {
        setError(res.error || t("cancelError"));
      }
    } catch {
      setError(tErrors("networkError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-destructive/10 rounded-3xl border border-destructive/25 p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="size-5 text-destructive shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-xs sm:text-sm">
          <p className="font-bold text-heading">{t("cancelSectionTitle")}</p>
          <p className="text-muted-foreground mt-0.5 leading-relaxed">
            {t("cancelConfirm")}
          </p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {showConfirm ? (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={loading}
            onClick={handleCancel}
            className="min-h-11 font-bold text-xs gap-2 press"
          >
            {loading && <Spinner className="size-3.5" aria-label={t("cancelConfirmButton")} />}
            <span>{t("cancelConfirmButton")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => setShowConfirm(false)}
            className="min-h-11 text-xs press"
          >
            {t("cancelBackButton")}
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowConfirm(true)}
          className="min-h-11 bg-card text-destructive border-destructive/30 hover:bg-destructive/10 font-bold text-xs press"
        >
          {t("cancelOrder")}
        </Button>
      )}
    </div>
  );
}
