"use client";

import { AlertCircle, ArrowRight, RefreshCw, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatCdf } from "@/lib/format/locale-format";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface CheckoutSummaryProps {
  totalItemsCount: number;
  subtotalCdf: number | null;
  deliveryFeeCdf: number | null;
  totalDue: number | null;
  usdEquivalentFormatted?: string | null;
  isEstimating?: boolean;
  estimateError?: string | null;
  onRetryEstimate?: () => void;
  isSubmitting: boolean;
}

export function CheckoutSummary({
  totalItemsCount,
  subtotalCdf,
  deliveryFeeCdf,
  totalDue,
  usdEquivalentFormatted,
  isEstimating = false,
  estimateError,
  onRetryEstimate,
  isSubmitting,
}: CheckoutSummaryProps) {
  const t = useTranslations("checkout");
  const tErrors = useTranslations("errors");
  const locale = useLocale();

  const renderAmount = (amount: number | null, shimmerWidth: string) => {
    if (isEstimating) {
      return <span className={`inline-block h-4 ${shimmerWidth} rounded bg-muted animate-shimmer`} />;
    }
    if (amount === null) {
      return <span className="font-mono text-muted-foreground">—</span>;
    }
    return formatCdf(amount, locale);
  };

  return (
    <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 space-y-4">
      <div className="p-5 sm:p-6 bg-card rounded-2xl border border-border shadow-2xs space-y-4">
        <h3 className="text-base font-bold text-heading border-b border-border pb-3">
          {t("stepReview")}
        </h3>

        {estimateError && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertDescription className="flex flex-col gap-2">
              <span>{estimateError}</span>
              {onRetryEstimate && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRetryEstimate}
                  className="w-fit min-h-9 gap-1.5 text-xs"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  <span>{tErrors("retry")}</span>
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2 text-xs sm:text-sm">
          <div className="flex justify-between items-center text-muted-foreground">
            <span>{t("subtotalWithCount", { count: totalItemsCount })}</span>
            <span className="font-mono font-semibold text-heading">
              {renderAmount(subtotalCdf, "w-20")}
            </span>
          </div>
          <div className="flex justify-between items-center text-muted-foreground">
            <span>{t("deliveryFeeLabel")}</span>
            <span className="font-mono font-semibold text-heading">
              {renderAmount(deliveryFeeCdf, "w-16")}
            </span>
          </div>
          <div className="pt-3 border-t border-border flex justify-between items-center text-sm sm:text-base font-black text-heading">
            <span>{t("amountDueOnDelivery")}</span>
            <span className="font-mono text-primary text-base sm:text-lg">
              {renderAmount(totalDue, "w-24")}
            </span>
          </div>
          {!isEstimating && usdEquivalentFormatted && (
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{t("usdEquivalentLabel")}</span>
              <span className="font-mono">{usdEquivalentFormatted}</span>
            </div>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-muted/50 border border-border flex items-center gap-2.5 text-xs text-muted-foreground">
          <ShieldCheck
            className="size-4 text-success shrink-0"
            aria-hidden="true"
          />
          <span>{t("cashOnDelivery")}</span>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          className="w-full min-h-12 font-bold py-4 text-base rounded-2xl shadow-sm gap-2 cursor-pointer press"
        >
          {isSubmitting ? (
            <>
              <Spinner className="size-4" aria-label={t("submitting")} />
              <span>{t("submitting")}</span>
            </>
          ) : (
            <>
              <span>{t("submitOrder")}</span>
              <ArrowRight className="size-5" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
