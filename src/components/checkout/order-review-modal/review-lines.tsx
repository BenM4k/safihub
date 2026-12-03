"use client";

import { ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatCdf } from "@/lib/format/locale-format";
import type { ReviewLineItem } from "../build-review-lines";

interface ReviewLinesProps {
  lines: ReviewLineItem[];
  totalItemsCount: number;
  subtotalCdf: number | null;
  deliveryFeeCdf: number | null;
  totalDue: number | null;
  usdEquivalentFormatted: string | null;
}

/**
 * Renders server-priced order line items, totals, and the cash-on-delivery note.
 */
export function ReviewLines({
  lines,
  totalItemsCount,
  subtotalCdf,
  deliveryFeeCdf,
  totalDue,
  usdEquivalentFormatted,
}: ReviewLinesProps) {
  const t = useTranslations("checkout");
  const tCart = useTranslations("cart");
  const locale = useLocale();

  const renderCdf = (amount: number | null) =>
    amount === null ? "—" : formatCdf(amount, locale);

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          {t("reviewItems")}
        </p>
        <ul className="max-h-48 overflow-y-auto divide-y divide-border rounded-xl border border-border bg-card px-3">
          {lines.map((line) => {
            const meta = [line.serviceName, line.fabricName]
              .filter(Boolean)
              .join(" · ");
            return (
              <li
                key={line.key}
                className="py-2.5 flex items-start justify-between gap-3 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-heading">
                    {line.quantity} × {line.itemName || tCart("itemFallback")}
                  </p>
                  {meta && (
                    <p className="text-xs text-muted-foreground truncate">
                      {meta}
                    </p>
                  )}
                </div>
                <span className="font-mono font-semibold text-heading shrink-0">
                  {formatCdf(line.lineTotal, locale)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-1.5 text-xs sm:text-sm pt-1">
        <div className="flex justify-between text-muted-foreground">
          <span>{t("subtotalWithCount", { count: totalItemsCount })}</span>
          <span className="font-mono font-semibold text-heading">
            {renderCdf(subtotalCdf)}
          </span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>{t("deliveryFeeLabel")}</span>
          <span className="font-mono font-semibold text-heading">
            {renderCdf(deliveryFeeCdf)}
          </span>
        </div>
        <div className="pt-2 border-t border-border flex justify-between items-center text-sm sm:text-base font-black text-heading">
          <span>{t("amountDueOnDelivery")}</span>
          <span className="font-mono text-primary">{renderCdf(totalDue)}</span>
        </div>
        {usdEquivalentFormatted && (
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{t("usdEquivalentLabel")}</span>
            <span className="font-mono">{usdEquivalentFormatted}</span>
          </div>
        )}
      </div>

      <div className="p-3 rounded-xl bg-muted/50 border border-border flex items-center gap-2.5 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 text-primary shrink-0" aria-hidden="true" />
        <span>{t("reviewPayment")}</span>
      </div>
    </div>
  );
}
