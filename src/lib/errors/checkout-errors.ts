import type { ValidationFailure } from "@/services/order/validation";
import { formatInteger } from "@/lib/format/locale-format";

export type CheckoutErrorMessageKey =
  | "accountBlocked"
  | "openOrderCapExceeded"
  | "dailyPhoneCapExceeded"
  | "emptyCartTitle"
  | "quantityLimitExceeded"
  | "houseNotAvailable"
  | "coverageRejected"
  | "slotInvalid"
  | "capacityReached"
  | "itemUnavailable"
  | "priceConfirmationNeeded"
  | "minOrderError"
  | "generalError";

/**
 * Resolves a structured `ValidationFailure` from `validateOrderCheckout` into
 * a localized message using the `checkout` next-intl namespace, avoiding raw
 * mixed English/French strings in user-facing UI.
 */
export function formatCheckoutValidationError(
  failure: Pick<ValidationFailure, "code" | "details">,
  locale: string,
  tCheckout: (
    key: CheckoutErrorMessageKey,
    values?: Record<string, string | number>
  ) => string
): string {
  switch (failure.code) {
    case "ACCOUNT_BLOCKED":
      return tCheckout("accountBlocked");
    case "OPEN_ORDER_CAP_EXCEEDED": {
      const max =
        typeof failure.details?.maxOpenOrders === "number"
          ? failure.details.maxOpenOrders
          : 2;
      return tCheckout("openOrderCapExceeded", { max });
    }
    case "DAILY_PHONE_CAP_EXCEEDED": {
      const max =
        typeof failure.details?.dailyCap === "number"
          ? failure.details.dailyCap
          : 3;
      return tCheckout("dailyPhoneCapExceeded", { max });
    }
    case "EMPTY_CART":
      return tCheckout("emptyCartTitle");
    case "QUANTITY_LIMIT_EXCEEDED":
      return tCheckout("quantityLimitExceeded");
    case "HOUSE_NOT_FOUND":
    case "HOUSE_INACTIVE":
    case "HOUSE_NOT_AVAILABLE":
      return tCheckout("houseNotAvailable");
    case "COVERAGE_REJECTED":
      return tCheckout("coverageRejected");
    case "CAPACITY_REACHED":
      return tCheckout("capacityReached");
    case "SLOT_INVALID":
      return tCheckout("slotInvalid");
    case "CATALOG_ITEM_INVALID":
    case "ITEM_NOT_OFFERED_BY_HOUSE":
      return tCheckout("itemUnavailable");
    case "PRICE_CHANGED":
      return tCheckout("priceConfirmationNeeded");
    case "MINIMUM_ORDER_NOT_MET": {
      const min =
        typeof failure.details?.minimumOrderAmount === "number"
          ? formatInteger(failure.details.minimumOrderAmount, locale)
          : "0";
      const missing =
        typeof failure.details?.missingAmount === "number"
          ? formatInteger(failure.details.missingAmount, locale)
          : "0";
      return tCheckout("minOrderError", { min, missing });
    }
    default:
      return tCheckout("generalError");
  }
}
