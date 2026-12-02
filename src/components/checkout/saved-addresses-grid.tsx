"use client";

import { Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CustomerAddressRecord, NeighborhoodRecord } from "@/dal";

interface SavedAddressesGridProps {
  savedAddresses: CustomerAddressRecord[];
  neighborhoods: NeighborhoodRecord[];
  selectedAddressId: string | null;
  onSelectSavedAddress: (addr: CustomerAddressRecord) => void;
}

export function SavedAddressesGrid({
  savedAddresses,
  neighborhoods,
  selectedAddressId,
  onSelectSavedAddress,
}: SavedAddressesGridProps) {
  const t = useTranslations("checkout");
  const tHouses = useTranslations("customerHouses");

  if (savedAddresses.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {t("savedAddresses")}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {savedAddresses.map((addr) => {
          const isSelected = selectedAddressId === addr.id;
          const isServedAddr = neighborhoods.some(
            (n) => n.id === addr.neighborhoodId && n.status === "served"
          );
          return (
            <button
              key={addr.id}
              type="button"
              disabled={!isServedAddr}
              aria-pressed={isSelected}
              onClick={() => onSelectSavedAddress(addr)}
              className={`min-h-11 p-3 rounded-xl border text-left text-xs ${
                !isServedAddr
                  ? "border-border bg-muted/30 text-muted-foreground opacity-60 cursor-not-allowed"
                  : isSelected
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-2xs cursor-pointer card-interactive press"
                    : "border-border bg-muted/40 hover:border-border-strong text-muted-foreground hover:text-foreground cursor-pointer card-interactive press"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-heading truncate">
                  {addr.label || addr.neighborhoodName}
                </p>
                {!isServedAddr && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground shrink-0">
                    {tHouses("neighborhoodUnservedBadge")}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                {addr.landmark} ({addr.neighborhoodName})
              </p>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1">
                <Phone className="size-3 text-muted-foreground/70" aria-hidden="true" />
                <span>{addr.phone}</span>
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
