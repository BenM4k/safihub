"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneAccountMatch } from "./phone-account-match";
import type { PhoneAccountMatchState } from "./use-phone-account-lookup";

interface CheckoutContactFieldsProps {
  phone: string;
  onChangePhone: (val: string) => void;
  customerName?: string;
  onChangeCustomerName?: (val: string) => void;
  isGuest?: boolean;
  phoneMatch?: PhoneAccountMatchState;
}

/**
 * Renders checkout phone and guest name inputs, hiding the guest name field
 * when the entered phone number already matches an existing customer account.
 */
export function CheckoutContactFields({
  phone,
  onChangePhone,
  customerName,
  onChangeCustomerName,
  isGuest = false,
  phoneMatch,
}: CheckoutContactFieldsProps) {
  const t = useTranslations("checkout");
  const showGuestName =
    isGuest && Boolean(onChangeCustomerName) && phoneMatch?.status !== "matched";

  return (
    <>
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
        {isGuest && <PhoneAccountMatch match={phoneMatch} />}
      </div>

      {showGuestName && onChangeCustomerName && (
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
    </>
  );
}
