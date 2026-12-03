import "server-only";
import { createHash, timingSafeEqual } from "crypto";
import {
  createDisputeTransaction,
  getCustomerHouseDetail,
  getCustomerOrders,
  getOrderById,
  getOrderByIdempotencyKey,
  getOrderEvents,
  getOrderItems,
  getOrderByTrackingToken,
  getUserById,
  insertOrderWithDetails,
  transitionOrderStatusAtomic,
  updateOrderDeliverySlot,
  type OrderDetailRecord,
  type OrderEventRecord,
  type OrderItemRecord,
  type OrderListItemRecord,
} from "@/dal";
import { err, ok, type Result } from "@/lib/result";
import { toDrcNationalDigits } from "@/lib/phone-utils";
import { resolveCustomerByPhone } from "@/services/customer/phone-lookup.service";
import type { OrderStatus } from "@/services/db/schema";
import {
  fromBukavuDateTime,
  toBukavuDateTime,
} from "@/services/availability/bukavu-time";
import { convertCdfToUsd } from "@/services/pricing";
import { buildOrderValidationContext } from "./context";
import {
  validateOrderCheckout,
  type CartLineItemInput,
  type CheckoutInput,
  type ValidationFailure,
} from "./validation";
import { computeAcceptanceDeadlines } from "./deadlines";
import { transitionOrder } from "./transitions";
import { ACTIVE_ORDER_STATUSES } from "./transition-table";
import { trackOrderCancelled, trackOrderPlaced } from "@/services/analytics";
import { getAppBaseUrl, queueEmailNotification } from "@/services/email";

/**
 * Derives a deterministic guest user ID from `(phone, idempotencyKey)` so
 * guest checkout retries (sequential or concurrent) share one `customerId`,
 * preserving `(customerId, idempotencyKey)` uniqueness without orphan users.
 */
export function deriveDeterministicGuestId(
  phone: string,
  idempotencyKey: string
): string {
  const normalizedPhone = phone.trim().replace(/\s+/g, "");
  const normalizedKey = idempotencyKey.trim();
  const digest = createHash("sha256")
    .update(`${normalizedPhone}:${normalizedKey}`)
    .digest("hex")
    .slice(0, 32);
  return `usr_guest_${digest}`;
}

function isSameCheckoutPhone(a: string, b: string): boolean {
  const digitsA = toDrcNationalDigits(a);
  const digitsB = toDrcNationalDigits(b);
  if (digitsA && digitsB) return digitsA === digitsB;
  return a.trim().replace(/\s+/g, "") === b.trim().replace(/\s+/g, "");
}

export interface CartEstimateResult {
  items: Array<{
    houseItemId: string;
    serviceId: string;
    itemId: string;
    fabricId: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  itemsTotal: number;
  deliveryFee: number;
  totalDue: number;
  exchangeRateCdfPerUsd: number;
  itemsSubtotalUsd: {
    amountCents: number;
    formatted: string;
  };
  usdEquivalent: {
    amountCents: number;
    formatted: string;
  };
  minimumOrderMet: boolean;
  minimumOrderAmount: number;
  missingAmount: number;
  priceChanges: Array<{
    itemId: string;
    oldPrice: number;
    newPrice: number;
  }>;
}

export async function estimateCustomerCart(
  houseId: string,
  items: CartLineItemInput[],
  customerNeighborhoodId?: string
): Promise<Result<CartEstimateResult, string>> {
  const context = await buildOrderValidationContext({ houseId });
  const house = context.houses.get(houseId);
  if (!house) {
    return err("HOUSE_NOT_FOUND");
  }

  let deliveryFee = 0;
  if (customerNeighborhoodId) {
    const custNeighborhood = context.neighborhoods.get(customerNeighborhoodId);
    const houseNeighborhood = context.neighborhoods.get(house.neighborhoodId);
    if (custNeighborhood && houseNeighborhood) {
      const zf = context.zoneFees.find(
        (fee) =>
          fee.customerZoneId === custNeighborhood.zoneId &&
          fee.houseZoneId === houseNeighborhood.zoneId
      );
      if (zf) deliveryFee = zf.deliveryFee;
    }
  }

  const calculatedItems = [];
  const priceChanges = [];
  let subtotal = 0;

  for (const line of items) {
    const houseItem = context.houseItems.find(
      (hi) =>
        hi.houseId === house.id &&
        hi.serviceId === line.serviceId &&
        hi.itemId === line.itemId &&
        hi.fabricId === line.fabricId &&
        hi.isActive
    );

    if (!houseItem) {
      return err("ITEM_NOT_OFFERED_BY_HOUSE");
    }

    if (line.expectedUnitPrice !== undefined && line.expectedUnitPrice !== houseItem.price) {
      priceChanges.push({
        itemId: line.itemId,
        oldPrice: line.expectedUnitPrice,
        newPrice: houseItem.price,
      });
    }

    const lineTotal = houseItem.price * line.quantity;
    subtotal += lineTotal;

    calculatedItems.push({
      houseItemId: houseItem.id,
      serviceId: line.serviceId,
      itemId: line.itemId,
      fabricId: line.fabricId,
      quantity: line.quantity,
      unitPrice: houseItem.price,
      lineTotal,
    });
  }

  const totalDue = subtotal + deliveryFee;
  const exchangeRateCdfPerUsd = context.activeExchangeRate?.rate ?? 2850;
  const rateOptions = {
    rateIsCdfPerUsd: context.activeExchangeRate?.isCdfPerUsd ?? true,
  };
  const itemsSubtotalUsd = convertCdfToUsd(
    subtotal,
    exchangeRateCdfPerUsd,
    rateOptions
  );
  const usdEquivalent = convertCdfToUsd(
    totalDue,
    exchangeRateCdfPerUsd,
    rateOptions
  );

  const minimumOrderMet = subtotal >= house.minimumOrderAmount;
  const missingAmount = Math.max(0, house.minimumOrderAmount - subtotal);

  return ok({
    items: calculatedItems,
    itemsTotal: subtotal,
    deliveryFee,
    totalDue,
    exchangeRateCdfPerUsd,
    itemsSubtotalUsd,
    usdEquivalent,
    minimumOrderMet,
    minimumOrderAmount: house.minimumOrderAmount,
    missingAmount,
    priceChanges,
  });
}

export type PlaceCustomerOrderInput =
  | CheckoutInput
  | (Omit<CheckoutInput, "customerId"> & {
      customerId?: undefined;
      guestProfile: {
        name?: string;
        phone: string;
      };
    });

export async function placeCustomerOrder(
  input: PlaceCustomerOrderInput
): Promise<Result<{ orderId: string; code: string; trackingToken: string }, ValidationFailure>> {
  let resolvedCustomerId: string;
  let isGuestOrder = false;

  if ("guestProfile" in input && !input.customerId) {
    const derivedGuestId = deriveDeterministicGuestId(
      input.guestProfile.phone,
      input.idempotencyKey
    );
    const existingByKey = await getOrderByIdempotencyKey(input.idempotencyKey);
    if (
      existingByKey &&
      (existingByKey.customerId === derivedGuestId ||
        isSameCheckoutPhone(existingByKey.contactPhone, input.guestProfile.phone))
    ) {
      resolvedCustomerId = existingByKey.customerId;
    } else {
      const matchRes = await resolveCustomerByPhone(input.guestProfile.phone);
      if (matchRes.ok && matchRes.value) {
        resolvedCustomerId = matchRes.value.id;
      } else {
        isGuestOrder = true;
        resolvedCustomerId = derivedGuestId;
      }
    }
  } else {
    resolvedCustomerId = input.customerId ?? "";
  }

  const normalizedInput: CheckoutInput = {
    ...input,
    customerId: resolvedCustomerId,
  };

  const context = await buildOrderValidationContext({
    houseId: normalizedInput.houseId,
    customerId: resolvedCustomerId,
    idempotencyKey: normalizedInput.idempotencyKey,
    contactPhone: normalizedInput.contactPhone,
  });
  const validationRes = validateOrderCheckout(normalizedInput, context);

  if (!validationRes.ok) {
    return err(validationRes.error);
  }

  const payload = validationRes.value;

  // Handle Idempotent duplicate check (AC 3)
  if (payload.isDuplicate && payload.existingOrderId) {
    const existing = context.existingOrders.find((o) => o.id === payload.existingOrderId);
    let trackingToken = existing?.trackingToken;
    if (!trackingToken) {
      const dbOrder = await getOrderById(payload.existingOrderId);
      trackingToken = dbOrder?.trackingToken || "";
    }
    return ok({
      orderId: payload.existingOrderId,
      code: existing?.code || "EXISTING",
      trackingToken,
    });
  }

  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
  const randomSuffix = Math.floor(1000 + Math.random() * 9000).toString();
  const orderCode = `ORD-${dateStr}-${randomSuffix}`;
  const trackingToken = crypto.randomUUID();

  // Task 10.2: Optional first-order screening (AC 16)
  // When screening is active, a customer with no completed orders starts as awaiting_confirmation.
  const isFirstOrder = (context.customerCompletedOrdersCount ?? 0) === 0;
  const requiresScreening = Boolean(context.settings.firstOrderScreening && isFirstOrder);
  const initialStatus: OrderStatus = requiresScreening ? "awaiting_confirmation" : "created";

  // Acceptance timer starts only when status is created (spec 14 & 18)
  const deadlines = requiresScreening
    ? { deadlineAt: null, reminderAt: null, escalationAt: null }
    : computeAcceptanceDeadlines(
        now,
        context.settings.acceptanceDelayMinutes,
        context.houseHours.filter((h) => h.houseId === normalizedInput.houseId),
        context.houseClosures.filter((c) => c.houseId === normalizedInput.houseId)
      );

  const created = await insertOrderWithDetails({
    guestUser:
      isGuestOrder && "guestProfile" in input
        ? {
            id: resolvedCustomerId,
            name: input.guestProfile.name?.trim() || "Client Invité",
            phone: input.guestProfile.phone,
          }
        : undefined,
    order: {
      code: orderCode,
      trackingToken,
      idempotencyKey: normalizedInput.idempotencyKey,
      customerId: resolvedCustomerId,
      houseId: normalizedInput.houseId,
      neighborhoodId: normalizedInput.customerNeighborhoodId,
      landmark: normalizedInput.landmark,
      contactPhone: normalizedInput.contactPhone,
      source: normalizedInput.source ?? "app",
      status: initialStatus,
      currency: "CDF",
      paymentCurrency: normalizedInput.paymentCurrency ?? "CDF",
      exchangeRateUsed: payload.exchangeRateUsed ?? null,
      itemsTotal: payload.itemsTotal,
      adjustedItemsTotal: null,
      deliveryFee: payload.deliveryFee,
      commissionBps: payload.commissionBps,
      commissionAmount: payload.commissionAmount,
      totalDue: payload.totalDue,
      deliveryConfirmationCode: null, // Generated at delivery start (Task 10.3)
      pickupSlotStart: payload.pickupSlotStart,
      pickupSlotEnd: payload.pickupSlotEnd,
      deliverySlotStart: null,
      deliverySlotEnd: null,
      acceptanceDeadlineAt: deadlines.deadlineAt,
    },
    items: payload.items.map((it) => ({
      houseItemId: it.houseItemId,
      serviceId: it.serviceId,
      itemId: it.itemId,
      fabricId: it.fabricId,
      declaredQuantity: it.quantity,
      unitPrice: it.unitPrice,
      status: "accepted",
    })),
    event: {
      type: "status_change",
      fromStatus: null,
      toStatus: initialStatus,
      actorId: resolvedCustomerId,
      actorRole: "customer",
      note: "Commande passée par le client",
    },
  });

  if (created.wasDuplicate) {
    return ok({
      orderId: created.orderId,
      code: created.code,
      trackingToken: created.trackingToken,
    });
  }

  // Track order_placed event (Task 10.4)
  trackOrderPlaced({
    userId: resolvedCustomerId,
    orderId: created.orderId,
    houseId: normalizedInput.houseId,
    source: normalizedInput.source ?? "app",
    amount: payload.totalDue,
    currency: "CDF",
  }).catch(() => {});

  // Queue idempotent order confirmation email in background using server-validated prices
  try {
    const customer = await getUserById(resolvedCustomerId);
    if (customer?.email && !customer.isGuest) {
      const baseUrl = getAppBaseUrl();
      const pickupStartStr = new Date(normalizedInput.pickupSlot.start).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Africa/Lubumbashi",
      });
      const pickupEndStr = new Date(normalizedInput.pickupSlot.end).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Africa/Lubumbashi",
      });

      const emailItems = payload.items
        .map((it) => {
          const itemInfo = context.masterItems.get(it.itemId);
          const serviceInfo = context.masterServices.get(it.serviceId);
          const itemName = itemInfo?.name;
          if (!itemName) return null;
          const displayName = serviceInfo?.name
            ? `${itemName} (${serviceInfo.name})`
            : itemName;
          return {
            name: displayName,
            quantity: it.quantity,
            priceCdf: it.unitPrice,
          };
        })
        .filter((i): i is NonNullable<typeof i> => i !== null);

      await queueEmailNotification({
        kind: "order_confirmation",
        orderId: created.orderId,
        email: customer.email,
        customerName: customer.name || "Client SafiHub",
        orderCode: created.code,
        houseName: context.houses.get(normalizedInput.houseId)?.name || "Pressing Partenaire",
        pickupWindow: `${pickupStartStr} - ${pickupEndStr}`,
        deliveryAddress: normalizedInput.landmark || "Bukavu",
        items: emailItems,
        totalAmountCdf: payload.totalDue,
        trackingUrl: `${baseUrl}/track/${created.trackingToken}`,
      });
    }
  } catch (err) {
    console.error("[placeCustomerOrder] Failed to queue order confirmation email:", err);
  }

  return ok({
    orderId: created.orderId,
    code: created.code,
    trackingToken: created.trackingToken,
  });
}

export async function cancelCustomerOrder(
  orderId: string,
  customerId: string,
  reason: string = "Annulation demandée par le client avant acceptation"
): Promise<Result<void, string>> {
  const order = await getOrderById(orderId);
  if (!order) return err("NOT_FOUND");
  if (order.customerId !== customerId) return err("FORBIDDEN");

  const transitionRes = transitionOrder(orderId, order.status, {
    targetStatus: "cancelled",
    actorId: customerId,
    actorRole: "customer",
    reason,
  });

  if (!transitionRes.ok) return err(transitionRes.error);

  const updated = await transitionOrderStatusAtomic({
    orderId,
    expectedStatus: order.status,
    newStatus: "cancelled",
    event: transitionRes.value.event,
  });

  if (updated === false) {
    return err("Conflit de concurrence: la commande a déjà changé de statut.");
  }

  // Track order_cancelled event (Task 10.4)
  trackOrderCancelled({
    orderId,
    userId: customerId,
    stage: order.status,
    reason,
  }).catch(() => {});

  return ok(undefined);
}

export function isTrackingTokenMatch(
  expected: string | null | undefined,
  candidate: string | null | undefined
): boolean {
  if (!expected || !candidate) return false;
  const expectedBuf = Buffer.from(expected, "utf8");
  const candidateBuf = Buffer.from(candidate, "utf8");
  if (expectedBuf.length !== candidateBuf.length) return false;
  return timingSafeEqual(expectedBuf, candidateBuf);
}

function verifyCustomerOrTrackingAccess(
  order: OrderDetailRecord,
  actorId: string,
  method: "app" | "tracking_link",
  trackingToken?: string
): boolean {
  if (order.customerId === actorId) {
    return true;
  }
  if (
    method === "tracking_link" &&
    isTrackingTokenMatch(order.trackingToken, trackingToken)
  ) {
    return true;
  }
  return false;
}

export async function approveCustomerPriceAdjustment(
  orderId: string,
  actorId: string,
  method: "app" | "tracking_link" = "app",
  trackingToken?: string
): Promise<Result<void, string>> {
  const order = await getOrderById(orderId);
  if (!order) return err("NOT_FOUND");
  if (!verifyCustomerOrTrackingAccess(order, actorId, method, trackingToken)) {
    return err("FORBIDDEN");
  }

  const resolvedActorId =
    actorId && actorId !== "guest-customer"
      ? actorId
      : method === "tracking_link"
        ? null
        : order.customerId;

  const transitionRes = transitionOrder(orderId, order.status, {
    targetStatus: "washing",
    actorId: resolvedActorId,
    actorRole: "customer",
    approvalMethod: method,
    note: "Ajustement de prix validé par le client",
  });

  if (!transitionRes.ok) return err(transitionRes.error);

  const updated = await transitionOrderStatusAtomic({
    orderId,
    expectedStatus: order.status,
    newStatus: "washing",
    event: transitionRes.value.event,
  });

  if (updated === false) {
    return err("Conflit de concurrence: la commande a déjà changé de statut.");
  }

  return ok(undefined);
}

export async function declineCustomerPriceAdjustment(
  orderId: string,
  actorId: string,
  method: "app" | "tracking_link" = "app",
  reason: string = "Ajustement de prix refusé par le client",
  trackingToken?: string
): Promise<Result<void, string>> {
  const order = await getOrderById(orderId);
  if (!order) return err("NOT_FOUND");
  if (!verifyCustomerOrTrackingAccess(order, actorId, method, trackingToken)) {
    return err("FORBIDDEN");
  }

  const resolvedActorId =
    actorId && actorId !== "guest-customer"
      ? actorId
      : method === "tracking_link"
        ? null
        : order.customerId;

  const transitionRes = transitionOrder(orderId, order.status, {
    targetStatus: "price_declined",
    actorId: resolvedActorId,
    actorRole: "customer",
    reason,
    note: `Refus via ${method}`,
  });

  if (!transitionRes.ok) return err(transitionRes.error);

  const updated = await transitionOrderStatusAtomic({
    orderId,
    expectedStatus: order.status,
    newStatus: "price_declined",
    event: transitionRes.value.event,
  });

  if (updated === false) {
    return err("Conflit de concurrence: la commande a déjà changé de statut.");
  }

  return ok(undefined);
}

/**
 * Restricted order projection for authenticated customer views (`/orders/[orderId]`).
 * Strips internal commission financials, tracking tokens, house phone, email, and admin notes.
 */
export interface CustomerOrderView {
  id: string;
  code: string;
  status: OrderStatus;
  currency: "CDF" | "USD";
  paymentCurrency: "CDF" | "USD";
  itemsTotal: number;
  deliveryFee: number;
  totalDue: number;
  houseId: string;
  houseName?: string;
  neighborhoodId: string;
  neighborhoodName?: string;
  landmark: string;
  pickupSlotStart: Date;
  pickupSlotEnd: Date;
  deliverySlotStart: Date | null;
  deliverySlotEnd: Date | null;
  deliveryConfirmationCode: string | null;
  createdAt: Date;
}

/**
 * Restricted order projection for public guest tracking (`/track/[token]`).
 * Strips all customer PII (phone, email, landmark, customerId), housePhone, commission,
 * trackingToken, and internal notes.
 */
export interface GuestTrackingView {
  id: string;
  code: string;
  status: OrderStatus;
  currency: "CDF" | "USD";
  itemsTotal: number;
  deliveryFee: number;
  totalDue: number;
  houseName?: string;
  neighborhoodName?: string;
  pickupSlotStart: Date;
  pickupSlotEnd: Date;
  deliverySlotStart: Date | null;
  deliverySlotEnd: Date | null;
  deliveryConfirmationCode: string | null;
  createdAt: Date;
}

/**
 * Minimal fields required by `ExpiredSwitchCard` so no PII or financials are serialized.
 */
export interface ExpiredOrderSwitchTarget {
  id: string;
  status: OrderStatus;
  houseId: string;
  houseName?: string;
  neighborhoodId: string;
}

export function toCustomerOrderView(
  order: OrderDetailRecord
): CustomerOrderView {
  return {
    id: order.id,
    code: order.code,
    status: order.status,
    currency: order.currency,
    paymentCurrency: order.paymentCurrency,
    itemsTotal: order.itemsTotal,
    deliveryFee: order.deliveryFee,
    totalDue: order.totalDue,
    houseId: order.houseId,
    houseName: order.houseName,
    neighborhoodId: order.neighborhoodId,
    neighborhoodName: order.neighborhoodName,
    landmark: order.landmark,
    pickupSlotStart: order.pickupSlotStart,
    pickupSlotEnd: order.pickupSlotEnd,
    deliverySlotStart: order.deliverySlotStart,
    deliverySlotEnd: order.deliverySlotEnd,
    deliveryConfirmationCode: order.deliveryConfirmationCode,
    createdAt: order.createdAt,
  };
}

export function toGuestTrackingView(
  order: OrderDetailRecord
): GuestTrackingView {
  return {
    id: order.id,
    code: order.code,
    status: order.status,
    currency: order.currency,
    itemsTotal: order.itemsTotal,
    deliveryFee: order.deliveryFee,
    totalDue: order.totalDue,
    houseName: order.houseName,
    neighborhoodName: order.neighborhoodName,
    pickupSlotStart: order.pickupSlotStart,
    pickupSlotEnd: order.pickupSlotEnd,
    deliverySlotStart: order.deliverySlotStart,
    deliverySlotEnd: order.deliverySlotEnd,
    deliveryConfirmationCode: order.deliveryConfirmationCode,
    createdAt: order.createdAt,
  };
}

export function isOrderDisputeEligible(status: OrderStatus): boolean {
  if (status === "disputed") return false;
  return (
    (ACTIVE_ORDER_STATUSES as readonly string[]).includes(status) ||
    status === "delivered"
  );
}

/**
 * Computes the server-side default Bukavu delivery window (next calendar day 09:00–11:00
 * Africa/Lubumbashi) when a house did not pre-populate a delivery slot.
 */
export function computeDefaultServerDeliverySlot(
  referenceNow: Date = new Date()
): { start: Date; end: Date } {
  const tomorrowDate = toBukavuDateTime(
    new Date(referenceNow.getTime() + 86_400_000)
  ).dateString;
  return {
    start: fromBukavuDateTime(tomorrowDate, "09:00"),
    end: fromBukavuDateTime(tomorrowDate, "11:00"),
  };
}

export async function confirmCustomerDeliverySlot(
  orderId: string,
  actorId: string,
  slot?: { start: Date; end: Date },
  method: "app" | "tracking_link" = "app",
  trackingToken?: string
): Promise<Result<void, string>> {
  const order = await getOrderById(orderId);
  if (!order) return err("NOT_FOUND");
  if (!verifyCustomerOrTrackingAccess(order, actorId, method, trackingToken)) {
    return err("FORBIDDEN");
  }

  let resolvedSlot: { start: Date; end: Date };
  if (order.deliverySlotStart && order.deliverySlotEnd) {
    resolvedSlot = {
      start: order.deliverySlotStart,
      end: order.deliverySlotEnd,
    };
  } else if (slot) {
    if (
      isNaN(slot.start.getTime()) ||
      isNaN(slot.end.getTime()) ||
      slot.end.getTime() <= slot.start.getTime() ||
      slot.start.getTime() < Date.now() - 60_000
    ) {
      return err("INVALID_INPUT");
    }
    resolvedSlot = slot;
  } else {
    resolvedSlot = computeDefaultServerDeliverySlot();
  }

  const resolvedActorId =
    actorId && actorId !== "guest-customer"
      ? actorId
      : method === "tracking_link"
        ? null
        : order.customerId;

  const transitionRes = transitionOrder(orderId, order.status, {
    targetStatus: "delivery_slot_confirmed",
    actorId: resolvedActorId,
    actorRole: "customer",
    note: `Créneau de livraison confirmé via ${method}`,
  });

  if (!transitionRes.ok) return err(transitionRes.error);

  try {
    await updateOrderDeliverySlot({
      orderId,
      expectedStatus: order.status,
      deliverySlotStart: resolvedSlot.start,
      deliverySlotEnd: resolvedSlot.end,
      newStatus: "delivery_slot_confirmed",
      event: transitionRes.value.event,
    });
  } catch (error) {
    return err(
      error instanceof Error ? error.message : "SERVICE_UNAVAILABLE"
    );
  }

  return ok(undefined);
}

export async function openCustomerOrderDispute(
  orderId: string,
  customerId: string,
  data: {
    type: "loss" | "damage" | "payment" | "other";
    description: string;
  }
): Promise<Result<{ disputeId: string }, string>> {
  const order = await getOrderById(orderId);
  if (!order) return err("NOT_FOUND");
  if (order.customerId !== customerId) return err("FORBIDDEN");
  if (!isOrderDisputeEligible(order.status)) return err("FORBIDDEN");

  const transitionRes = transitionOrder(orderId, order.status, {
    targetStatus: "disputed",
    actorId: customerId,
    actorRole: "customer",
    reason: data.description,
    payload: { disputeType: data.type },
  });

  if (!transitionRes.ok) return err(transitionRes.error);

  try {
    const res = await createDisputeTransaction({
      orderId,
      expectedStatus: order.status,
      openedBy: customerId,
      type: data.type,
      description: data.description,
      event: transitionRes.value.event,
    });
    return ok(res);
  } catch (error) {
    return err(
      error instanceof Error ? error.message : "SERVICE_UNAVAILABLE"
    );
  }
}

export async function getCustomerOrdersList(
  customerId: string
): Promise<OrderListItemRecord[]> {
  return await getCustomerOrders(customerId);
}

export async function getCustomerOrderDetail(
  orderId: string,
  customerId: string
): Promise<
  Result<
    {
      order: CustomerOrderView;
      items: OrderItemRecord[];
      events: OrderEventRecord[];
    },
    string
  >
> {
  const order = await getOrderById(orderId);
  if (!order) return err("NOT_FOUND");
  if (order.customerId !== customerId) return err("FORBIDDEN");

  const [items, events] = await Promise.all([
    getOrderItems(orderId),
    getOrderEvents(orderId),
  ]);

  return ok({ order: toCustomerOrderView(order), items, events });
}

export async function getPublicTrackingOrder(
  trackingToken: string
): Promise<
  Result<
    {
      order: GuestTrackingView;
      items: OrderItemRecord[];
      events: OrderEventRecord[];
    },
    string
  >
> {
  if (!trackingToken || trackingToken.trim().length === 0) {
    return err("INVALID_TOKEN");
  }

  const order = await getOrderByTrackingToken(trackingToken);
  if (!order) return err("NOT_FOUND");

  const [items, events] = await Promise.all([
    getOrderItems(order.id),
    getOrderEvents(order.id),
  ]);

  return ok({ order: toGuestTrackingView(order), items, events });
}

export interface ReorderPastOrderResult {
  houseId: string;
  houseName: string;
  houseSlug: string;
  neighborhoodId: string;
  items: Array<{
    houseItemId: string;
    serviceId: string;
    itemId: string;
    fabricId: string;
    itemName?: string;
    fabricName?: string;
    serviceName?: string;
    quantity: number;
    expectedUnitPrice: number;
  }>;
  priceChangesCount: number;
  unavailableItemsCount: number;
}

export type ReorderPastOrderErrorCode =
  | "ORDER_NOT_FOUND"
  | "ACCESS_DENIED"
  | "HOUSE_NOT_ACTIVE"
  | "ORDER_EMPTY"
  | "NO_ITEMS_AVAILABLE";

export async function reorderPastOrder(
  orderId: string,
  customerId: string
): Promise<Result<ReorderPastOrderResult, ReorderPastOrderErrorCode>> {
  const order = await getOrderById(orderId);
  if (!order) return err("ORDER_NOT_FOUND");
  if (order.customerId !== customerId) return err("ACCESS_DENIED");

  const houseDetail = await getCustomerHouseDetail(order.houseId);
  if (!houseDetail || houseDetail.house.isPaused) {
    return err("HOUSE_NOT_ACTIVE");
  }

  const pastItems = await getOrderItems(orderId);
  if (pastItems.length === 0) {
    return err("ORDER_EMPTY");
  }

  const validCartItems: ReorderPastOrderResult["items"] = [];
  let priceChangesCount = 0;
  let unavailableItemsCount = 0;

  for (const pi of pastItems) {
    const match = houseDetail.items.find(
      (hi) =>
        hi.serviceId === pi.serviceId &&
        hi.itemId === pi.itemId &&
        hi.fabricId === pi.fabricId &&
        !hi.isExcluded
    );

    if (match) {
      if (match.priceCdf !== pi.unitPrice) {
        priceChangesCount++;
      }
      validCartItems.push({
        houseItemId: match.houseItemId,
        serviceId: match.serviceId,
        itemId: match.itemId,
        fabricId: match.fabricId,
        itemName: match.itemNameFr,
        fabricName: match.fabricNameFr,
        serviceName: match.serviceNameFr,
        quantity: pi.declaredQuantity || 1,
        expectedUnitPrice: match.priceCdf,
      });
    } else {
      unavailableItemsCount++;
    }
  }

  if (validCartItems.length === 0) {
    return err("NO_ITEMS_AVAILABLE");
  }

  return ok({
    houseId: houseDetail.house.id,
    houseName: houseDetail.house.name,
    houseSlug: houseDetail.house.slug,
    neighborhoodId: order.neighborhoodId,
    items: validCartItems,
    priceChangesCount,
    unavailableItemsCount,
  });
}
