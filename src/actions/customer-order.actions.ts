"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { getCurrentUser } from "@/services/auth";
import { rateLimitCheckout } from "@/services/abuse";
import type { TimeSlot } from "@/services/availability";
import {
  approveCustomerPriceAdjustment,
  cancelCustomerOrder,
  confirmCustomerDeliverySlot,
  declineCustomerPriceAdjustment,
  estimateCustomerCart,
  getCheckoutPickupSlots,
  openCustomerOrderDispute,
  placeCustomerOrder,
  reorderPastOrder,
  type CartEstimateResult,
  type ReorderPastOrderResult,
} from "@/services/order";
import type { CartLineItemInput, CheckoutInput } from "@/services/order/validation";
import {
  formatCheckoutValidationError,
  type CheckoutErrorMessageKey,
} from "@/lib/errors/checkout-errors";

export interface CheckoutActionResult {
  success: boolean;
  orderId?: string;
  trackingToken?: string;
  code?: string;
  error?: string;
  failureCode?: string;
  details?: Record<string, unknown>;
  nextAvailableSlot?: TimeSlot | null;
}

const pickupSlotsParamsSchema = z.object({
  houseId: z.string().uuid(),
  neighborhoodId: z.string().uuid(),
});

export async function getPickupSlotsAction(
  houseId: string,
  neighborhoodId: string
): Promise<{
  success: boolean;
  slots: TimeSlot[];
  nextAvailableSlot: TimeSlot | null;
  bukavuTodayDate?: string;
  bukavuTomorrowDate?: string;
  reason?: string;
}> {
  const parsed = pickupSlotsParamsSchema.safeParse({ houseId, neighborhoodId });
  if (!parsed.success) {
    const tErrors = await getTranslations("errors");
    return {
      success: false,
      slots: [],
      nextAvailableSlot: null,
      reason: tErrors("invalidInput"),
    };
  }
  const res = await getCheckoutPickupSlots({
    houseId: parsed.data.houseId,
    neighborhoodId: parsed.data.neighborhoodId,
  });

  let localizedReason: string | undefined;
  if (res.failureCode) {
    const tCheckout = await getTranslations("checkout");
    if (res.failureCode === "HOUSE_NOT_FOUND") {
      localizedReason = tCheckout("houseNotAvailable");
    } else if (res.failureCode === "INVALID_NEIGHBORHOOD") {
      localizedReason = tCheckout("selectNeighborhoodError");
    } else {
      localizedReason = tCheckout("coverageRejected");
    }
  }

  return {
    success: true,
    slots: res.slots,
    nextAvailableSlot: res.nextAvailableSlot,
    bukavuTodayDate: res.bukavuTodayDate,
    bukavuTomorrowDate: res.bukavuTomorrowDate,
    reason: localizedReason,
  };
}

export async function getCartEstimateAction(
  houseId: string,
  items: CartLineItemInput[],
  customerNeighborhoodId?: string
): Promise<{ success: boolean; data?: CartEstimateResult; error?: string }> {
  const res = await estimateCustomerCart(houseId, items, customerNeighborhoodId);
  if (!res.ok) {
    const tCheckout = await getTranslations("checkout");
    const error =
      res.error === "HOUSE_NOT_FOUND"
        ? tCheckout("houseNotAvailable")
        : res.error === "ITEM_NOT_OFFERED_BY_HOUSE"
          ? tCheckout("itemUnavailable")
          : tCheckout("generalError");
    return { success: false, error };
  }
  return { success: true, data: res.value };
}

const checkoutOrderActionSchema = z.object({
  idempotencyKey: z.string().uuid("INVALID_INPUT"),
  houseId: z.string().uuid("HOUSE_NOT_FOUND"),
  customerNeighborhoodId: z.string().uuid("INVALID_NEIGHBORHOOD"),
  landmark: z.string().trim().min(2, "LANDMARK_REQUIRED").max(300, "LANDMARK_REQUIRED"),
  contactPhone: z.string().trim().min(6, "PHONE_REQUIRED").max(30, "PHONE_REQUIRED"),
  customerName: z.string().trim().max(120).optional(),
  pickupSlot: z.object({
    start: z.coerce.date(),
    end: z.coerce.date(),
  }),
  items: z
    .array(
      z.object({
        houseItemId: z.string().uuid().optional(),
        serviceId: z.string().uuid("ITEM_UNAVAILABLE"),
        itemId: z.string().uuid("ITEM_UNAVAILABLE"),
        fabricId: z.string().uuid("ITEM_UNAVAILABLE"),
        quantity: z.number().int().min(1).max(50),
        expectedUnitPrice: z.number().int().nonnegative().optional(),
      })
    )
    .min(1, "EMPTY_CART")
    .max(50),
  paymentCurrency: z.enum(["CDF", "USD"]).optional(),
});

export async function checkoutOrderAction(
  input: Omit<CheckoutInput, "customerId"> & { customerName?: string }
): Promise<CheckoutActionResult> {
  const [tCheckout, tErrors, locale] = await Promise.all([
    getTranslations("checkout"),
    getTranslations("errors"),
    getLocale(),
  ]);

  const parsed = checkoutOrderActionSchema.safeParse(input);
  if (!parsed.success) {
    const code = parsed.error.issues[0]?.message;
    const errorMessage =
      code === "INVALID_NEIGHBORHOOD"
        ? tCheckout("selectNeighborhoodError")
        : code === "LANDMARK_REQUIRED"
          ? tCheckout("landmarkError")
          : code === "PHONE_REQUIRED"
            ? tCheckout("phoneError")
            : code === "EMPTY_CART"
              ? tCheckout("emptyCartTitle")
              : tErrors("invalidInput");
    return {
      success: false,
      error: errorMessage,
    };
  }

  const validatedInput = parsed.data;
  const cookieStore = await cookies();
  const hasSessionCookie = Boolean(
    cookieStore.get("better-auth.session_token") ||
    cookieStore.get("__Secure-better-auth.session_token")
  );

  let user: Awaited<ReturnType<typeof getCurrentUser>> = null;
  try {
    user = await getCurrentUser({ fresh: true });
  } catch {
    return {
      success: false,
      error: tCheckout("sessionCheckError"),
      failureCode: "AUTH_REQUIRED",
    };
  }

  if (hasSessionCookie && !user) {
    return {
      success: false,
      error: tCheckout("sessionExpiredError"),
      failureCode: "AUTH_REQUIRED",
    };
  }

  const customerId = user?.id;

  // Rate limiting on checkout
  const rateLimitKey = customerId || validatedInput.contactPhone;
  const rateLimit = await rateLimitCheckout(rateLimitKey);
  if (!rateLimit.allowed) {
    return {
      success: false,
      error: tErrors("rateLimited"),
      failureCode: "RATE_LIMITED",
    };
  }

  // Guest user creation is deferred until validation passes inside placeCustomerOrder's
  // transaction using a deterministic (phone, idempotencyKey) ID, eliminating duplicate orders
  // and orphan guest users on 3G retries.
  const res = customerId
    ? await placeCustomerOrder({
        ...validatedInput,
        source: "app",
        customerId,
      })
    : await placeCustomerOrder({
        ...validatedInput,
        source: "app",
        guestProfile: {
          name: validatedInput.customerName || "Client Invité",
          phone: validatedInput.contactPhone,
        },
      });

  if (!res.ok) {
    const localizedError = formatCheckoutValidationError(
      res.error,
      locale,
      (key: CheckoutErrorMessageKey, values?: Record<string, string | number>) =>
        tCheckout(key as Parameters<typeof tCheckout>[0], values)
    );
    return {
      success: false,
      error: localizedError,
      failureCode: res.error.code,
      details: res.error.details,
      nextAvailableSlot: res.error.nextAvailableSlot,
    };
  }

  revalidatePath("/orders");
  revalidatePath("/partner", "layout");
  revalidatePath("/admin/orders");

  return {
    success: true,
    orderId: res.value.orderId,
    trackingToken: res.value.trackingToken,
    code: res.value.code,
  };
}

export async function cancelOrderAction(
  orderId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: "Vous devez être connecté pour annuler." };
  }

  const res = await cancelCustomerOrder(orderId, user.id, reason);
  if (!res.ok) {
    return { success: false, error: res.error };
  }

  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/partner", "layout");
  return { success: true };
}

export async function approvePriceAdjustmentAction(
  orderId: string,
  method: "app" | "tracking_link" = "app",
  trackingToken?: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser({ fresh: true });
  if (method === "app" && !user) {
    return { success: false, error: "Vous devez être connecté pour valider cet ajustement." };
  }
  const actorId = user?.id || "guest-customer";

  const res = await approveCustomerPriceAdjustment(orderId, actorId, method, trackingToken);
  if (!res.ok) {
    return { success: false, error: res.error };
  }

  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  if (trackingToken) {
    revalidatePath(`/track/${trackingToken}`);
  }
  return { success: true };
}

export async function declinePriceAdjustmentAction(
  orderId: string,
  method: "app" | "tracking_link" = "app",
  reason?: string,
  trackingToken?: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser({ fresh: true });
  if (method === "app" && !user) {
    return { success: false, error: "Vous devez être connecté pour refuser cet ajustement." };
  }
  const actorId = user?.id || "guest-customer";

  const res = await declineCustomerPriceAdjustment(orderId, actorId, method, reason, trackingToken);
  if (!res.ok) {
    return { success: false, error: res.error };
  }

  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  if (trackingToken) {
    revalidatePath(`/track/${trackingToken}`);
  }
  return { success: true };
}

export async function confirmDeliverySlotAction(
  orderId: string,
  slotStart?: string,
  slotEnd?: string,
  method: "app" | "tracking_link" = "app",
  trackingToken?: string
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser({ fresh: true });
  if (method === "app" && !user) {
    return { success: false, error: "Vous devez être connecté pour confirmer le créneau." };
  }
  const actorId = user?.id || "guest-customer";

  let slot: { start: Date; end: Date } | undefined;
  if (slotStart && slotEnd) {
    const start = new Date(slotStart);
    const end = new Date(slotEnd);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end.getTime() <= start.getTime()) {
      return { success: false, error: "Créneau de livraison invalide." };
    }
    slot = { start, end };
  }

  const res = await confirmCustomerDeliverySlot(
    orderId,
    actorId,
    slot,
    method,
    trackingToken
  );

  if (!res.ok) {
    return { success: false, error: res.error };
  }

  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  if (trackingToken) {
    revalidatePath(`/track/${trackingToken}`);
  }
  return { success: true };
}

export async function openDisputeAction(
  orderId: string,
  formData: FormData
): Promise<{ success: boolean; disputeId?: string; error?: string }> {
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: "Vous devez être connecté pour ouvrir un litige." };
  }

  const rawType = formData.get("type")?.toString();
  let type: "loss" | "damage" | "payment" | "other" = "other";
  if (rawType !== undefined && rawType !== null && rawType !== "") {
    if (rawType === "loss" || rawType === "damage" || rawType === "payment" || rawType === "other") {
      type = rawType;
    } else {
      return { success: false, error: "Type de litige invalide." };
    }
  }
  const description = formData.get("description")?.toString() || "";

  if (!description.trim()) {
    return { success: false, error: "Veuillez fournir un motif détaillé du litige." };
  }

  const res = await openCustomerOrderDispute(orderId, user.id, {
    type,
    description,
  });

  if (!res.ok) {
    return { success: false, error: res.error };
  }

  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/admin/orders");
  return { success: true, disputeId: res.value.disputeId };
}

export type ReorderActionErrorCode =
  | "UNAUTHENTICATED"
  | "ORDER_NOT_FOUND"
  | "ACCESS_DENIED"
  | "HOUSE_NOT_ACTIVE"
  | "ORDER_EMPTY"
  | "NO_ITEMS_AVAILABLE"
  | "REORDER_FAILED";

export interface ReorderPastOrderActionResult {
  success: boolean;
  data?: ReorderPastOrderResult;
  error?: string;
  errorCode?: ReorderActionErrorCode;
}

export async function reorderPastOrderAction(
  orderId: string
): Promise<ReorderPastOrderActionResult> {
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return {
      success: false,
      errorCode: "UNAUTHENTICATED",
      error: "UNAUTHENTICATED",
    };
  }

  const res = await reorderPastOrder(orderId, user.id);
  if (!res.ok) {
    return {
      success: false,
      errorCode: (res.error as ReorderActionErrorCode) || "REORDER_FAILED",
      error: res.error,
    };
  }

  return { success: true, data: res.value };
}
