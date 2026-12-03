"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatBukavuDate, formatBukavuTime } from "@/lib/format/locale-format";
import { formatDrcPhone } from "@/lib/phone-utils";
import type { NeighborhoodRecord } from "@/dal";
import type { TimeSlot } from "@/services/availability";

interface ReviewDetailsProps {
  houseName: string;
  customerName: string;
  slot: TimeSlot;
  neighborhood?: NeighborhoodRecord;
  landmark: string;
  phone: string;
}

/**
 * Presentational summary of house, customer, pickup window, address, and phone.
 */
export function ReviewDetails({
  houseName,
  customerName,
  slot,
  neighborhood,
  landmark,
  phone,
}: ReviewDetailsProps) {
  const t = useTranslations("checkout");
  const locale = useLocale();

  const pickupText = `${formatBukavuDate(slot.start, locale)} · ${formatBukavuTime(slot.start, locale)} – ${formatBukavuTime(slot.end, locale)}`;
  const neighborhoodLabel = neighborhood
    ? `${neighborhood.name} (${neighborhood.zoneName || "Bukavu"})`
    : "";
  const addressText = neighborhoodLabel
    ? `${neighborhoodLabel} — ${landmark}`
    : landmark;

  const rows: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: t("reviewHouse"), value: houseName },
    ...(customerName.trim()
      ? [{ label: t("reviewCustomer"), value: customerName.trim() }]
      : []),
    { label: t("reviewPickup"), value: pickupText },
    { label: t("reviewAddress"), value: addressText },
    { label: t("reviewPhone"), value: formatDrcPhone(phone), mono: true },
  ];

  return (
    <dl className="rounded-xl bg-muted/40 border border-border p-3.5 space-y-2 text-xs sm:text-sm">
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between items-start gap-3">
          <dt className="text-muted-foreground shrink-0">{row.label}</dt>
          <dd
            className={`text-right font-medium text-heading break-words ${
              row.mono ? "font-mono" : ""
            }`}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
