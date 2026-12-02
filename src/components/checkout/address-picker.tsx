"use client";

import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SavedAddressesGrid } from "./saved-addresses-grid";
import type { CustomerAddressRecord, NeighborhoodRecord } from "@/dal";

interface AddressPickerProps {
  savedAddresses: CustomerAddressRecord[];
  neighborhoods: NeighborhoodRecord[];
  selectedAddressId: string | null;
  onSelectSavedAddress: (addr: CustomerAddressRecord) => void;
  neighborhoodId: string;
  onChangeNeighborhood: (id: string) => void;
  landmark: string;
  onChangeLandmark: (val: string) => void;
  phone: string;
  onChangePhone: (val: string) => void;
  customerName?: string;
  onChangeCustomerName?: (val: string) => void;
  isGuest?: boolean;
}

export function AddressPicker({
  savedAddresses,
  neighborhoods,
  selectedAddressId,
  onSelectSavedAddress,
  neighborhoodId,
  onChangeNeighborhood,
  landmark,
  onChangeLandmark,
  phone,
  onChangePhone,
  customerName,
  onChangeCustomerName,
  isGuest = false,
}: AddressPickerProps) {
  const t = useTranslations("checkout");
  const tHouses = useTranslations("customerHouses");

  const sortedNeighborhoods = [
    ...neighborhoods.filter((n) => n.status === "served"),
    ...neighborhoods.filter((n) => n.status !== "served"),
  ];

  const selectItems = sortedNeighborhoods.map((n) => ({
    value: n.id,
    label: `${n.name} (${n.zoneName || "Bukavu"})`,
    disabled: n.status !== "served",
  }));

  const handleNeighborhoodChange = (val: string) => {
    const target = neighborhoods.find((n) => n.id === val);
    if (!target || target.status !== "served") return;
    onChangeNeighborhood(val);
  };

  return (
    <div className="p-5 bg-card rounded-2xl border border-border shadow-2xs space-y-4">
      <div className="flex items-center gap-2 text-sm font-bold text-heading border-b border-border pb-2">
        <MapPin className="size-4 text-primary" aria-hidden="true" />
        <span>{t("stepAddress")}</span>
      </div>

      <SavedAddressesGrid
        savedAddresses={savedAddresses}
        neighborhoods={neighborhoods}
        selectedAddressId={selectedAddressId}
        onSelectSavedAddress={onSelectSavedAddress}
      />

      <div className="space-y-3.5 pt-1">
        {isGuest && onChangeCustomerName && (
          <div className="space-y-1.5">
            <Label htmlFor="checkout-customer-name" className="text-xs font-semibold text-muted-foreground">
              {t("customerName")}
            </Label>
            <Input
              id="checkout-customer-name"
              type="text"
              required
              maxLength={120}
              value={customerName || ""}
              onChange={(e) => onChangeCustomerName(e.target.value)}
              placeholder={t("customerNamePlaceholder")}
              className="text-base sm:text-sm"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="checkout-neighborhood-select" className="text-xs font-semibold text-muted-foreground">
            {t("neighborhood")}
          </Label>
          <Select
            name="neighborhoodId"
            required
            items={selectItems}
            value={neighborhoodId || undefined}
            onValueChange={handleNeighborhoodChange}
          >
            <SelectTrigger
              id="checkout-neighborhood-select"
              aria-label={t("neighborhood")}
              className="w-full min-h-11 rounded-xl border border-border bg-card text-base sm:text-sm text-foreground cursor-pointer"
            >
              <SelectValue placeholder={tHouses("chooseNeighborhood")} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {sortedNeighborhoods.map((n) => {
                  const isServed = n.status === "served";
                  return (
                    <SelectItem
                      key={n.id}
                      value={n.id}
                      disabled={!isServed}
                      label={`${n.name} (${n.zoneName || "Bukavu"})`}
                      className="bg-card text-foreground"
                    >
                      <span className="flex items-center justify-between gap-2 w-full">
                        <span>
                          {n.name} ({n.zoneName || "Bukavu"})
                        </span>
                        {!isServed && (
                          <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground shrink-0">
                            {tHouses("neighborhoodUnservedBadge")}
                          </span>
                        )}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="checkout-landmark" className="text-xs font-semibold text-muted-foreground">
            {t("landmark")}
          </Label>
          <Input
            id="checkout-landmark"
            type="text"
            required
            maxLength={300}
            value={landmark}
            onChange={(e) => onChangeLandmark(e.target.value)}
            placeholder={t("landmarkPlaceholder")}
            className="text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="checkout-phone" className="text-xs font-semibold text-muted-foreground">
            {t("contactPhone")}
          </Label>
          <Input
            id="checkout-phone"
            type="tel"
            required
            maxLength={30}
            value={phone}
            onChange={(e) => onChangePhone(e.target.value)}
            placeholder={t("phonePlaceholder")}
            className="text-base sm:text-sm"
          />
        </div>
      </div>
    </div>
  );
}
