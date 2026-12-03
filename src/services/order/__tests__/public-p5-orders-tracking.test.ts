import { describe, it, expect, vi, beforeEach } from "vitest";
import type { OrderDetailRecord } from "@/dal";
import type { OrderStatus } from "@/services/db/schema";

vi.mock("server-only", () => ({}));

const {
  mockGetOrderById,
  mockUpdateOrderDeliverySlot,
  mockCreateDisputeTransaction,
  mockGetOrderItems,
  mockGetOrderEvents,
  mockGetOrderByTrackingToken,
} = vi.hoisted(() => ({
  mockGetOrderById: vi.fn(),
  mockUpdateOrderDeliverySlot: vi.fn(),
  mockCreateDisputeTransaction: vi.fn(),
  mockGetOrderItems: vi.fn(),
  mockGetOrderEvents: vi.fn(),
  mockGetOrderByTrackingToken: vi.fn(),
}));

vi.mock("@/dal", () => ({
  getOrderById: mockGetOrderById,
  getOrderByIdempotencyKey: vi.fn(),
  updateOrderDeliverySlot: mockUpdateOrderDeliverySlot,
  createDisputeTransaction: mockCreateDisputeTransaction,
  getOrderItems: mockGetOrderItems,
  getOrderEvents: mockGetOrderEvents,
  getOrderByTrackingToken: mockGetOrderByTrackingToken,
  getCustomerHouseDetail: vi.fn(),
  getCustomerOrders: vi.fn(),
  getUserById: vi.fn(),
  insertOrderWithDetails: vi.fn(),
  transitionOrderStatusAtomic: vi.fn(),
}));

import {
  computeDefaultServerDeliverySlot,
  confirmCustomerDeliverySlot,
  getCustomerOrderDetail,
  getPublicTrackingOrder,
  isOrderDisputeEligible,
  openCustomerOrderDispute,
  toCustomerOrderView,
  toGuestTrackingView,
} from "../customer-order.service";
import { getOrderStatusMeta } from "@/components/orders/order-status-badge";
import { toBukavuDateTime } from "@/services/availability/bukavu-time";

function makeFullOrderRecord(
  overrides: Partial<OrderDetailRecord> = {}
): OrderDetailRecord {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    code: "SH-2026-0042",
    customerId: "usr_cust_secret",
    houseId: "22222222-2222-4222-8222-222222222222",
    neighborhoodId: "33333333-3333-4333-8333-333333333333",
    status: "ready",
    currency: "CDF",
    paymentCurrency: "CDF",
    exchangeRate: 2850,
    commissionBps: 1500,
    commissionAmount: 3000,
    itemsTotal: 20000,
    deliveryFee: 3000,
    totalDue: 23000,
    landmark: "Près de la Pharmacie Centrale, Ibanda",
    contactPhone: "+243812345678",
    pickupSlotStart: new Date("2026-12-03T06:00:00.000Z"),
    pickupSlotEnd: new Date("2026-12-03T08:00:00.000Z"),
    deliverySlotStart: null,
    deliverySlotEnd: null,
    deliveryConfirmationCode: "8492",
    trackingToken: "trk_secret_token_xyz",
    houseName: "Safi Pressing Ibanda",
    housePhone: "+243990001122",
    neighborhoodName: "Ndendere",
    customerName: "Aline",
    customerPhone: "+243812345678",
    customerEmail: "aline@example.com",
    notes: "Internal admin note: VIP",
    createdAt: new Date("2026-12-02T10:00:00.000Z"),
    updatedAt: new Date("2026-12-02T10:00:00.000Z"),
    ...overrides,
  } as OrderDetailRecord;
}

describe("Phase 5 — Restricted Order Projections", () => {
  it("toCustomerOrderView strips commission, trackingToken, emails, phones, and internal notes", () => {
    const raw = makeFullOrderRecord();
    const view = toCustomerOrderView(raw);

    expect(view.id).toBe(raw.id);
    expect(view.code).toBe(raw.code);
    expect(view.totalDue).toBe(23000);
    expect(view.landmark).toBe(raw.landmark);

    const record = view as unknown as Record<string, unknown>;
    expect(record).not.toHaveProperty("commissionBps");
    expect(record).not.toHaveProperty("commissionAmount");
    expect(record).not.toHaveProperty("trackingToken");
    expect(record).not.toHaveProperty("customerEmail");
    expect(record).not.toHaveProperty("customerPhone");
    expect(record).not.toHaveProperty("contactPhone");
    expect(record).not.toHaveProperty("housePhone");
    expect(record).not.toHaveProperty("notes");
  });

  it("toGuestTrackingView strips all customer PII, landmark, customerId, and internal fields", () => {
    const raw = makeFullOrderRecord();
    const view = toGuestTrackingView(raw);

    expect(view.id).toBe(raw.id);
    expect(view.code).toBe(raw.code);
    expect(view.houseName).toBe("Safi Pressing Ibanda");
    expect(view.neighborhoodName).toBe("Ndendere");
    expect(view.deliveryConfirmationCode).toBe("8492");

    const record = view as unknown as Record<string, unknown>;
    expect(record).not.toHaveProperty("customerId");
    expect(record).not.toHaveProperty("customerName");
    expect(record).not.toHaveProperty("customerPhone");
    expect(record).not.toHaveProperty("contactPhone");
    expect(record).not.toHaveProperty("customerEmail");
    expect(record).not.toHaveProperty("landmark");
    expect(record).not.toHaveProperty("housePhone");
    expect(record).not.toHaveProperty("commissionBps");
    expect(record).not.toHaveProperty("commissionAmount");
    expect(record).not.toHaveProperty("trackingToken");
    expect(record).not.toHaveProperty("notes");
  });

  it("getCustomerOrderDetail & getPublicTrackingOrder return restricted projections", async () => {
    const raw = makeFullOrderRecord();
    mockGetOrderById.mockResolvedValue(raw);
    mockGetOrderByTrackingToken.mockResolvedValue(raw);
    mockGetOrderItems.mockResolvedValue([]);
    mockGetOrderEvents.mockResolvedValue([]);

    const custRes = await getCustomerOrderDetail(raw.id, raw.customerId);
    expect(custRes.ok).toBe(true);
    if (custRes.ok) {
      expect(custRes.value.order).not.toHaveProperty("commissionAmount");
      expect(custRes.value.order).not.toHaveProperty("trackingToken");
    }

    const guestRes = await getPublicTrackingOrder("trk_secret_token_xyz");
    expect(guestRes.ok).toBe(true);
    if (guestRes.ok) {
      expect(guestRes.value.order).not.toHaveProperty("landmark");
      expect(guestRes.value.order).not.toHaveProperty("customerPhone");
      expect(guestRes.value.order).not.toHaveProperty("commissionBps");
    }
  });
});

describe("Phase 5 — Dispute Eligibility", () => {
  it("allows disputes for active statuses and delivered orders", () => {
    const eligible: OrderStatus[] = [
      "created",
      "accepted",
      "picked_up",
      "washing",
      "ready",
      "delivery_in_progress",
      "delivered",
    ];
    for (const status of eligible) {
      expect(isOrderDisputeEligible(status)).toBe(true);
    }
  });

  it("rejects disputes for cancelled, expired, rejected, and already-disputed orders", () => {
    const ineligible: OrderStatus[] = [
      "cancelled",
      "expired",
      "rejected",
      "disputed",
    ];
    for (const status of ineligible) {
      expect(isOrderDisputeEligible(status)).toBe(false);
    }
  });

  it("openCustomerOrderDispute rejects ineligible status with FORBIDDEN", async () => {
    mockGetOrderById.mockResolvedValue(
      makeFullOrderRecord({ status: "cancelled" })
    );

    const res = await openCustomerOrderDispute(
      "11111111-1111-4111-8111-111111111111",
      "usr_cust_secret",
      { type: "loss", description: "Article manquant après annulation" }
    );

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toBe("FORBIDDEN");
    }
    expect(mockCreateDisputeTransaction).not.toHaveBeenCalled();
  });
});

describe("Phase 5 — Server-Clock Delivery Slot Confirmation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computeDefaultServerDeliverySlot returns tomorrow 09:00–11:00 in Africa/Lubumbashi", () => {
    // 2026-12-02T14:00:00Z is 16:00 in Africa/Lubumbashi (UTC+2)
    const refNow = new Date("2026-12-02T14:00:00.000Z");
    const slot = computeDefaultServerDeliverySlot(refNow);

    const startBukavu = toBukavuDateTime(slot.start);
    const endBukavu = toBukavuDateTime(slot.end);

    expect(startBukavu.dateString).toBe("2026-12-03");
    expect(startBukavu.timeString).toBe("09:00");
    expect(endBukavu.dateString).toBe("2026-12-03");
    expect(endBukavu.timeString).toBe("11:00");
  });

  it("confirmCustomerDeliverySlot computes server-side default slot when order has no preset slot and none provided", async () => {
    mockGetOrderById.mockResolvedValue(
      makeFullOrderRecord({
        status: "ready",
        deliverySlotStart: null,
        deliverySlotEnd: null,
      })
    );
    mockUpdateOrderDeliverySlot.mockResolvedValue(undefined);

    const res = await confirmCustomerDeliverySlot(
      "11111111-1111-4111-8111-111111111111",
      "usr_cust_secret",
      undefined,
      "app"
    );

    expect(res.ok).toBe(true);
    expect(mockUpdateOrderDeliverySlot).toHaveBeenCalledTimes(1);
    const arg = mockUpdateOrderDeliverySlot.mock.calls[0][0];
    expect(arg.newStatus).toBe("delivery_slot_confirmed");
    expect(arg.deliverySlotStart).toBeInstanceOf(Date);
    expect(arg.deliverySlotEnd).toBeInstanceOf(Date);
    expect(arg.deliverySlotEnd.getTime() - arg.deliverySlotStart.getTime()).toBe(
      2 * 60 * 60 * 1000
    );
  });

  it("confirmCustomerDeliverySlot preserves existing order proposed slot", async () => {
    const proposedStart = new Date("2026-12-04T08:00:00.000Z");
    const proposedEnd = new Date("2026-12-04T10:00:00.000Z");
    mockGetOrderById.mockResolvedValue(
      makeFullOrderRecord({
        status: "ready",
        deliverySlotStart: proposedStart,
        deliverySlotEnd: proposedEnd,
      })
    );
    mockUpdateOrderDeliverySlot.mockResolvedValue(undefined);

    const res = await confirmCustomerDeliverySlot(
      "11111111-1111-4111-8111-111111111111",
      "usr_cust_secret",
      undefined,
      "app"
    );

    expect(res.ok).toBe(true);
    const arg = mockUpdateOrderDeliverySlot.mock.calls[0][0];
    expect(arg.deliverySlotStart).toEqual(proposedStart);
    expect(arg.deliverySlotEnd).toEqual(proposedEnd);
  });

  it("confirmCustomerDeliverySlot rejects invalid or past explicit slots", async () => {
    mockGetOrderById.mockResolvedValue(
      makeFullOrderRecord({
        status: "ready",
        deliverySlotStart: null,
        deliverySlotEnd: null,
      })
    );

    const pastSlot = {
      start: new Date("2020-01-01T08:00:00.000Z"),
      end: new Date("2020-01-01T10:00:00.000Z"),
    };
    const res = await confirmCustomerDeliverySlot(
      "11111111-1111-4111-8111-111111111111",
      "usr_cust_secret",
      pastSlot,
      "app"
    );

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toBe("INVALID_INPUT");
    }
    expect(mockUpdateOrderDeliverySlot).not.toHaveBeenCalled();
  });
});

describe("Phase 5 — Order Status Metadata Map", () => {
  it("maps every canonical OrderStatus cleanly without prototype pollution", () => {
    const allStatuses: OrderStatus[] = [
      "awaiting_confirmation",
      "created",
      "accepted",
      "pickup_assigned",
      "pickup_in_progress",
      "picked_up",
      "received",
      "price_adjusted",
      "washing",
      "ready",
      "delivery_slot_confirmed",
      "delivery_assigned",
      "delivery_in_progress",
      "delivered",
      "rejected",
      "expired",
      "cancelled",
      "pickup_failed",
      "price_declined",
      "delivery_failed",
      "disputed",
    ];

    for (const status of allStatuses) {
      const meta = getOrderStatusMeta(status);
      expect(meta).not.toBeNull();
      expect(meta?.key).toBe(status);
      expect(meta?.className).toBeTruthy();
    }

    // Old typo & prototype properties must return null
    expect(getOrderStatusMeta("house_accepted")).toBeNull();
    expect(getOrderStatusMeta("toString")).toBeNull();
    expect(getOrderStatusMeta("constructor")).toBeNull();
  });
});
