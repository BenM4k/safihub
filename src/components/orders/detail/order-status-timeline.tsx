import { getLocale, getTranslations } from "next-intl/server";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Truck,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { OrderEventRecord } from "@/dal";
import { getStructuredDisputeResolution } from "@/lib/order-event-formatters";
import { formatBukavuDateTime } from "@/lib/format/locale-format";
import { getOrderStatusMeta } from "@/components/orders/order-status-badge";

interface OrderStatusTimelineProps {
  events: OrderEventRecord[];
  currentStatus: string;
}

const APPROVAL_METHOD_KEYS = new Set([
  "app",
  "tracking_link",
  "on_the_spot",
  "phone",
]);

const EVENT_TYPE_KEYS = new Set([
  "status_change",
  "price_adjustment",
  "approval",
  "assignment",
  "payment",
  "note",
]);

export async function OrderStatusTimeline({
  events,
}: OrderStatusTimelineProps) {
  const [t, tEvents, locale] = await Promise.all([
    getTranslations("orders"),
    getTranslations("common.orderEvents"),
    getLocale(),
  ]);

  const getEventIcon = (toStatus: string | null) => {
    if (
      toStatus === "cancelled" ||
      toStatus === "expired" ||
      toStatus === "rejected" ||
      toStatus === "price_declined" ||
      toStatus === "pickup_failed" ||
      toStatus === "delivery_failed"
    ) {
      return <XCircle className="size-4 text-destructive" aria-hidden="true" />;
    }
    if (toStatus === "price_adjusted" || toStatus === "disputed") {
      return (
        <AlertTriangle className="size-4 text-warning" aria-hidden="true" />
      );
    }
    if (toStatus === "washing" || toStatus === "ready") {
      return <Sparkles className="size-4 text-primary" aria-hidden="true" />;
    }
    if (toStatus === "delivery_in_progress" || toStatus === "delivered") {
      return <Truck className="size-4 text-success" aria-hidden="true" />;
    }
    return (
      <CheckCircle2
        className="size-4 text-muted-foreground"
        aria-hidden="true"
      />
    );
  };

  return (
    <div className="p-6 bg-card rounded-2xl border border-border shadow-2xs space-y-4">
      <h2 className="text-base font-bold text-heading flex items-center gap-2 border-b border-border pb-3">
        <Clock className="size-4 text-primary" aria-hidden="true" />
        <span>{t("timelineTitle")}</span>
      </h2>

      <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
        {events.map((ev) => {
          const disputeMeta = getStructuredDisputeResolution(ev.payload);
          const categoryLabel = disputeMeta
            ? disputeMeta.compensationAmount !== null
              ? tEvents("disputeResolvedWithCompensation", {
                  amount: disputeMeta.compensationAmount,
                  currency: disputeMeta.currency,
                })
              : tEvents("disputeResolved")
            : null;

          const statusMeta = ev.toStatus
            ? getOrderStatusMeta(ev.toStatus)
            : null;
          const localizedTitle = statusMeta
            ? t(`statuses.${statusMeta.key}`)
            : EVENT_TYPE_KEYS.has(ev.type)
              ? t(`eventTypes.${ev.type}` as Parameters<typeof t>[0])
              : ev.note || ev.type;

          const approvalLabel =
            ev.approvalMethod && APPROVAL_METHOD_KEYS.has(ev.approvalMethod)
              ? t(
                  `approvalMethods.${ev.approvalMethod}` as Parameters<
                    typeof t
                  >[0]
                )
              : ev.approvalMethod;

          return (
            <div key={ev.id} className="relative group">
              <span className="absolute -left-6 top-0.5 size-5 rounded-full bg-card border-2 border-border flex items-center justify-center">
                {getEventIcon(ev.toStatus)}
              </span>

              <div className="space-y-0.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="space-y-0.5">
                    {categoryLabel && (
                      <p className="text-xs font-bold text-heading">
                        {categoryLabel}
                      </p>
                    )}
                    <p
                      className={
                        categoryLabel
                          ? "text-xs text-foreground"
                          : "text-xs font-bold text-heading"
                      }
                    >
                      {localizedTitle}
                    </p>
                  </div>
                  <span className="text-[11px] text-muted-foreground shrink-0">
                    {formatBukavuDateTime(ev.createdAt, locale)}
                  </span>
                </div>

                {ev.type === "note" && ev.note && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {ev.note}
                  </p>
                )}

                {approvalLabel && (
                  <p className="text-[11px] text-success font-medium">
                    {t("approvalMethodLabel", { method: approvalLabel })}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
