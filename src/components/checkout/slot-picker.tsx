"use client";

import { Clock, Calendar, AlertCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toBukavuDateTime } from "@/services/availability";
import type { TimeSlot } from "@/services/availability";
import {
  formatBukavuDate,
  formatBukavuDateTime,
} from "@/lib/format/locale-format";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";

interface SlotPickerProps {
  slots: TimeSlot[];
  isLoading: boolean;
  neighborhoodSelected: boolean;
  selectedSlot: TimeSlot | null;
  onSelectSlot: (slot: TimeSlot) => void;
  nextProposedSlot?: TimeSlot | null;
  onAcceptProposedSlot?: (slot: TimeSlot) => void;
  bukavuTodayDate?: string;
  bukavuTomorrowDate?: string;
  reason?: string | null;
}

function formatSlotLabel(
  slot: TimeSlot,
  locale: string,
  t: (key: string) => string,
  bukavuTodayDate?: string,
  bukavuTomorrowDate?: string
): string {
  const start = new Date(slot.start);
  const end = new Date(slot.end);
  const startLocal = toBukavuDateTime(start);
  const endLocal = toBukavuDateTime(end);

  let dayLabel: string;
  if (bukavuTodayDate && startLocal.dateString === bukavuTodayDate) {
    dayLabel = t("today");
  } else if (bukavuTomorrowDate && startLocal.dateString === bukavuTomorrowDate) {
    dayLabel = t("tomorrow");
  } else {
    dayLabel = formatBukavuDate(start, locale, {
      weekday: "short",
      day: "numeric",
    });
  }

  const startFormatted = startLocal.timeString.replace(":", "h");
  const endFormatted = endLocal.timeString.replace(":", "h");

  return `${dayLabel} · ${startFormatted} - ${endFormatted}`;
}

export function SlotPicker({
  slots,
  isLoading,
  neighborhoodSelected,
  selectedSlot,
  onSelectSlot,
  nextProposedSlot,
  onAcceptProposedSlot,
  bukavuTodayDate,
  bukavuTomorrowDate,
  reason,
}: SlotPickerProps) {
  const t = useTranslations("checkout");
  const locale = useLocale();

  const isSelected = (slot: TimeSlot) => {
    if (!selectedSlot) return false;
    return new Date(selectedSlot.start).getTime() === new Date(slot.start).getTime();
  };

  return (
    <div className="p-5 bg-card rounded-2xl border border-border shadow-2xs space-y-3">
      <div className="flex items-center gap-2 text-sm font-bold text-heading border-b border-border pb-2">
        <Calendar className="size-4 text-primary" aria-hidden="true" />
        <span>{t("stepPickup")}</span>
      </div>

      {nextProposedSlot && (
        <div className="p-3.5 rounded-xl bg-warning/10 border border-warning/30 text-warning text-xs space-y-2.5 animate-enter">
          <div className="flex items-start gap-2">
            <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">
                {t("nextAvailableSlotNotice")}
              </p>
              <p className="mt-0.5 text-muted-foreground">
                {formatBukavuDateTime(nextProposedSlot.start, locale, {
                  weekday: "long",
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>
          {onAcceptProposedSlot && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => onAcceptProposedSlot(nextProposedSlot)}
              className="min-h-11 text-xs font-bold press"
            >
              {t("acceptNextSlot")}
            </Button>
          )}
        </div>
      )}

      {!neighborhoodSelected ? (
        <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
          {t("selectNeighborhoodFirst")}
        </div>
      ) : isLoading ? (
        <div className="p-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Spinner className="size-4" aria-label={t("slotsLoading")} />
          <span>{t("slotsLoading")}</span>
        </div>
      ) : slots.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
          {reason || t("noSlotsAvailable")}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {slots.map((slot, idx) => {
            const active = isSelected(slot);
            return (
              <button
                key={`${new Date(slot.start).toISOString()}-${idx}`}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectSlot(slot)}
                className={`min-h-11 p-3 rounded-xl border text-left flex items-center justify-between text-xs cursor-pointer card-interactive press ${
                  active
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-2xs"
                    : "border-border bg-muted/40 hover:border-border-strong text-muted-foreground hover:text-foreground font-medium"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Clock
                    className={`size-3.5 shrink-0 ${
                      active ? "text-primary" : "text-muted-foreground/70"
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {formatSlotLabel(
                      slot,
                      locale,
                      t,
                      bukavuTodayDate,
                      bukavuTomorrowDate
                    )}
                  </span>
                </div>
                {active && (
                  <span
                    className="size-2 rounded-full bg-primary shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
