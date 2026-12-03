"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { getCurrentUser } from "@/services/auth";
import {
  rateLimitCheckout,
  rateLimitPhoneLookup,
  rateLimitTrackingMutation,
  rateLimitTrackingMutationByIp,
} from "@/services/abuse";
import { resolveCustomerByPhone } from "@/services/customer/phone-lookup.service";
import { disputeFormSchema } from "@/lib/validations/dispute.schema";
import { extractClientIp } from "@/lib/http/client-ip";
import { resolvePublicErrorKey } from "@/lib/errors/public-error-keys";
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

const phoneLookupSchema = z.string().trim().min(6).max(30);

export async function lookupCheckoutPhoneAction(phone: string): Promise<{
  success: boolean;
  match: { firstName: string | null } | null;
  error?: string;
}> {
  const parsed = phoneLookupSchema.safeParse(phone);
  if (!parsed.success) {
    return { success: true, match: null };
  }

  if (await getCurrentUser()) {
    return { success: true, match: null };
  }

  const reqHeaders = await headers();
  const clientIp = extractClientIp(reqHeaders) ?? "unknown";
  const rateLimit = await rateLimitPhoneLookup(clientIp);
  if (!rateLimit.allowed) {
    const tErrors = await getTranslations("errors");
    return { success: false, match: null, error: tErrors("rateLimited") };
  }

  const res = await resolveCustomerByPhone(parsed.data);
  return {
    success: true,
    match: res.ok && res.value ? { firstName: res.value.firstName } : null,
  };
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

const orderIdSchema = z.string().uuid();

const cancelOrderSchema = z.object({
  orderId: orderIdSchema,
  reason: z.string().trim().max(500).optional(),
});

const trackingMutationSchema = z.object({
  orderId: orderIdSchema,
  method: z.enum(["app", "tracking_link"]).default("app"),
  trackingToken: z.string().trim().min(1).max(200).optional(),
});

const declineAdjustmentSchema = trackingMutationSchema.extend({
  reason: z.string().trim().max(500).optional(),
});

const openDisputeSchema = disputeFormSchema.extend({
  orderId: orderIdSchema,
});

async function enforceTrackingLinkRateLimit(
  method: "app" | "tracking_link",
  trackingToken?: string
): Promise<boolean> {
  if (method !== "tracking_link") return true;
  const reqHeaders = await headers();
  const clientIp = extractClientIp(reqHeaders) ?? "unknown";
  const ipLimit = await rateLimitTrackingMutationByIp(clientIp);
  if (!ipLimit.allowed) return false;
  const limit = await rateLimitTrackingMutation(
    clientIp,
    trackingToken || "missing"
  );
  return limit.allowed;
}

export async function cancelOrderAction(
  orderId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  const tErrors = await getTranslations("errors");
  const parsed = cancelOrderSchema.safeParse({ orderId, reason });
  if (!parsed.success) {
    const isOrderIdError = parsed.error.issues.some(
      (issue) => issue.path[0] === "orderId"
    );
    return {
      success: false,
      error: tErrors(isOrderIdError ? "invalidOrderId" : "invalidInput"),
    };
  }

  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: tErrors("unauthorized") };
  }

  const res = await cancelCustomerOrder(
    parsed.data.orderId,
    user.id,
    parsed.data.reason
  );
  if (!res.ok) {
    return {
      success: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  revalidatePath(`/orders/${parsed.data.orderId}`);
  revalidatePath("/orders");
  revalidatePath("/partner", "layout");
  return { success: true };
}

export async function approvePriceAdjustmentAction(
  orderId: string,
  method: "app" | "tracking_link" = "app",
  trackingToken?: string
): Promise<{ success: boolean; error?: string }> {
  const tErrors = await getTranslations("errors");
  const parsed = trackingMutationSchema.safeParse({
    orderId,
    method,
    trackingToken,
  });
  if (!parsed.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const allowed = await enforceTrackingLinkRateLimit(
    parsed.data.method,
    parsed.data.trackingToken
  );
  if (!allowed) {
    return { success: false, error: tErrors("rateLimited") };
  }

  const user = await getCurrentUser({ fresh: true });
  if (parsed.data.method === "app" && !user) {
    return { success: false, error: tErrors("unauthorized") };
  }
  if (parsed.data.method === "tracking_link" && !parsed.data.trackingToken) {
    return { success: false, error: tErrors("invalidToken") };
  }
  const actorId = user?.id || "guest-customer";

  const res = await approveCustomerPriceAdjustment(
    parsed.data.orderId,
    actorId,
    parsed.data.method,
    parsed.data.trackingToken
  );
  if (!res.ok) {
    return {
      success: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  revalidatePath(`/orders/${parsed.data.orderId}`);
  revalidatePath("/orders");
  if (parsed.data.trackingToken) {
    revalidatePath(`/track/${parsed.data.trackingToken}`);
  }
  return { success: true };
}

export async function declinePriceAdjustmentAction(
  orderId: string,
  method: "app" | "tracking_link" = "app",
  reason?: string,
  trackingToken?: string
): Promise<{ success: boolean; error?: string }> {
  const tErrors = await getTranslations("errors");
  const parsed = declineAdjustmentSchema.safeParse({
    orderId,
    method,
    reason,
    trackingToken,
  });
  if (!parsed.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const allowed = await enforceTrackingLinkRateLimit(
    parsed.data.method,
    parsed.data.trackingToken
  );
  if (!allowed) {
    return { success: false, error: tErrors("rateLimited") };
  }

  const user = await getCurrentUser({ fresh: true });
  if (parsed.data.method === "app" && !user) {
    return { success: false, error: tErrors("unauthorized") };
  }
  if (parsed.data.method === "tracking_link" && !parsed.data.trackingToken) {
    return { success: false, error: tErrors("invalidToken") };
  }
  const actorId = user?.id || "guest-customer";

  const res = await declineCustomerPriceAdjustment(
    parsed.data.orderId,
    actorId,
    parsed.data.method,
    parsed.data.reason,
    parsed.data.trackingToken
  );
  if (!res.ok) {
    return {
      success: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  revalidatePath(`/orders/${parsed.data.orderId}`);
  revalidatePath("/orders");
  if (parsed.data.trackingToken) {
    revalidatePath(`/track/${parsed.data.trackingToken}`);
  }
  return { success: true };
}

/**
 * Confirms the delivery slot for a ready order.
 * Never accepts client-clock timestamps: the server confirms the order's proposed
 * slot or computes the next valid Bukavu delivery slot using the server clock.
 */
export async function confirmDeliverySlotAction(
  orderId: string,
  method: "app" | "tracking_link" = "app",
  trackingToken?: string
): Promise<{ success: boolean; error?: string }> {
  const tErrors = await getTranslations("errors");
  const parsed = trackingMutationSchema.safeParse({
    orderId,
    method,
    trackingToken,
  });
  if (!parsed.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const allowed = await enforceTrackingLinkRateLimit(
    parsed.data.method,
    parsed.data.trackingToken
  );
  if (!allowed) {
    return { success: false, error: tErrors("rateLimited") };
  }

  const user = await getCurrentUser({ fresh: true });
  if (parsed.data.method === "app" && !user) {
    return { success: false, error: tErrors("unauthorized") };
  }
  if (parsed.data.method === "tracking_link" && !parsed.data.trackingToken) {
    return { success: false, error: tErrors("invalidToken") };
  }
  const actorId = user?.id || "guest-customer";

  const res = await confirmCustomerDeliverySlot(
    parsed.data.orderId,
    actorId,
    undefined,
    parsed.data.method,
    parsed.data.trackingToken
  );

  if (!res.ok) {
    return {
      success: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  revalidatePath(`/orders/${parsed.data.orderId}`);
  revalidatePath("/orders");
  if (parsed.data.trackingToken) {
    revalidatePath(`/track/${parsed.data.trackingToken}`);
  }
  return { success: true };
}

export async function openDisputeAction(
  orderId: string,
  formData: FormData
): Promise<{ success: boolean; disputeId?: string; error?: string }> {
  const tErrors = await getTranslations("errors");
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: tErrors("unauthorized") };
  }

  const rawType = formData.get("type")?.toString() || "other";
  const rawDescription = formData.get("description")?.toString() || "";

  const parsed = openDisputeSchema.safeParse({
    orderId,
    type: rawType,
    description: rawDescription,
  });
  if (!parsed.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const res = await openCustomerOrderDispute(parsed.data.orderId, user.id, {
    type: parsed.data.type,
    description: parsed.data.description,
  });

  if (!res.ok) {
    return {
      success: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  revalidatePath(`/orders/${parsed.data.orderId}`);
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
  const parsedId = orderIdSchema.safeParse(orderId);
  if (!parsedId.success) {
    return {
      success: false,
      errorCode: "ORDER_NOT_FOUND",
      error: "ORDER_NOT_FOUND",
    };
  }

  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return {
      success: false,
      errorCode: "UNAUTHENTICATED",
      error: "UNAUTHENTICATED",
    };
  }

  const res = await reorderPastOrder(parsedId.data, user.id);
  if (!res.ok) {
    return {
      success: false,
      errorCode: (res.error as ReorderActionErrorCode) || "REORDER_FAILED",
      error: res.error,
    };
  }

  return { success: true, data: res.value };
}
