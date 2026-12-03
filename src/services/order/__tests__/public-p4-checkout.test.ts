import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deriveDeterministicGuestId,
  estimateCustomerCart,
  placeCustomerOrder,
} from "@/services/order/customer-order.service";
import { getCheckoutPickupSlots } from "@/services/order/pickup-slots.service";
import { formatCheckoutValidationError } from "@/lib/errors/checkout-errors";
import type { OrderValidationContext } from "@/services/order/validation";
import type { SlotAvailabilityContext } from "@/services/order/context";

const HOUSE_ID = "11111111-1111-4111-8111-111111111111";
const NEIGH_ID = "22222222-2222-4222-8222-222222222222";
const ZONE_ID = "33333333-3333-4333-8333-333333333333";
const SERVICE_ID = "44444444-4444-4444-8444-444444444444";
const ITEM_ID = "55555555-5555-4555-8555-555555555555";
const FABRIC_ID = "66666666-6666-4666-8666-666666666666";
const HOUSE_ITEM_ID = "77777777-7777-4777-8777-777777777777";
const COURIER_ID = "88888888-8888-4888-8888-888888888888";

const mocks = vi.hoisted(() => ({
  buildOrderValidationContext: vi.fn(),
  buildSlotAvailabilityContext: vi.fn(),
  insertOrderWithDetails: vi.fn(),
  getOrderById: vi.fn(),
  getOrderByIdempotencyKey: vi.fn(),
  getUserById: vi.fn(),
  findCustomerByNationalPhone: vi.fn(),
  queueEmailNotification: vi.fn(),
  trackOrderPlaced: vi.fn(),
}));

vi.mock("@/services/order/context", () => ({
  buildOrderValidationContext: (...args: unknown[]) =>
    mocks.buildOrderValidationContext(...args),
  buildSlotAvailabilityContext: (...args: unknown[]) =>
    mocks.buildSlotAvailabilityContext(...args),
}));

vi.mock("@/dal", () => ({
  insertOrderWithDetails: (...args: unknown[]) =>
    mocks.insertOrderWithDetails(...args),
  getOrderById: (...args: unknown[]) => mocks.getOrderById(...args),
  getOrderByIdempotencyKey: (...args: unknown[]) =>
    mocks.getOrderByIdempotencyKey(...args),
  getUserById: (...args: unknown[]) => mocks.getUserById(...args),
  findCustomerByNationalPhone: (...args: unknown[]) =>
    mocks.findCustomerByNationalPhone(...args),
  createDisputeTransaction: vi.fn(),
  getCustomerHouseDetail: vi.fn(),
  getCustomerOrders: vi.fn(),
  getOrderEvents: vi.fn(),
  getOrderItems: vi.fn(),
  getOrderByTrackingToken: vi.fn(),
  transitionOrderStatusAtomic: vi.fn(),
  updateOrderDeliverySlot: vi.fn(),
}));

vi.mock("@/services/email", () => ({
  getAppBaseUrl: () => "https://safihub.online",
  queueEmailNotification: (...args: unknown[]) =>
    mocks.queueEmailNotification(...args),
}));

vi.mock("@/services/analytics", () => ({
  trackOrderPlaced: (...args: unknown[]) => mocks.trackOrderPlaced(...args),
  trackOrderCancelled: vi.fn(async () => {}),
}));

function makeBaseContext(
  overrides: Partial<OrderValidationContext> = {}
): OrderValidationContext {
  // Monday 2026-06-15 08:30 Bukavu (UTC+2 -> 06:30 UTC)
  const now = new Date("2026-06-15T06:30:00.000Z");
  return {
    existingOrders: [],
    houses: new Map([
      [
        HOUSE_ID,
        {
          id: HOUSE_ID,
          name: "Pressing Lac Kivu",
          neighborhoodId: NEIGH_ID,
          isActive: true,
          isPaused: false,
          pausedUntil: null,
          maxDistanceLevel: 3,
          minimumOrderAmount: 5000,
          commissionBps: 1500,
          cutoffMinutes: 0,
          dailyCapacity: 50,
          reviewStatus: "approved",
        },
      ],
    ]),
    neighborhoods: new Map([
      [
        NEIGH_ID,
        {
          id: NEIGH_ID,
          name: "Ibanda",
          zoneId: ZONE_ID,
          status: "served",
          pauseReason: null,
        },
      ],
    ]),
    houseCoverage: [
      {
        houseId: HOUSE_ID,
        neighborhoodId: NEIGH_ID,
        isActive: true,
        pausedUntil: null,
      },
    ],
    zoneFees: [
      {
        customerZoneId: ZONE_ID,
        houseZoneId: ZONE_ID,
        deliveryFee: 2500,
        distanceLevel: 0,
      },
    ],
    masterServices: new Map([
      [SERVICE_ID, { id: SERVICE_ID, name: "Lavage & Repassage", isActive: true }],
    ]),
    masterItems: new Map([
      [ITEM_ID, { id: ITEM_ID, name: "Chemise", isActive: true }],
    ]),
    masterFabrics: new Map([
      [FABRIC_ID, { id: FABRIC_ID, name: "Coton", isActive: true }],
    ]),
    houseItems: [
      {
        id: HOUSE_ITEM_ID,
        houseId: HOUSE_ID,
        serviceId: SERVICE_ID,
        itemId: ITEM_ID,
        fabricId: FABRIC_ID,
        price: 3500,
        isActive: true,
      },
    ],
    houseHours: [
      {
        houseId: HOUSE_ID,
        weekday: 1, // Monday
        opensAt: "08:00:00",
        closesAt: "18:00:00",
      },
    ],
    houseClosures: [],
    courierShifts: [
      {
        courierId: COURIER_ID,
        weekday: 1,
        startsAt: "08:00:00",
        endsAt: "18:00:00",
      },
    ],
    courierZones: [{ courierId: COURIER_ID, zoneId: ZONE_ID }],
    bookedOrdersByDate: {},
    currentTime: now,
    settings: {
      maxItemsPerOrder: 50,
      defaultCommissionBps: 1500,
      maxCoverageDistanceLevel: 3,
      acceptanceDelayMinutes: 45,
      leadTimeMinutes: 30,
      firstOrderScreening: false,
      maxOpenOrdersPerCustomer: 3,
      dailyOrderCapPerPhone: 3,
    },
    activeExchangeRate: { rate: 2900, isCdfPerUsd: true },
    customerOpenOrdersCount: 0,
    customerCompletedOrdersCount: 1,
    dailyOrdersForPhoneCount: 0,
    isCustomerBlocked: false,
    ...overrides,
  };
}

// Monday 10:00 - 12:00 Bukavu (UTC+2 -> 08:00 - 10:00 UTC)
const VALID_SLOT = {
  start: new Date("2026-06-15T08:00:00.000Z"),
  end: new Date("2026-06-15T10:00:00.000Z"),
};

describe("Public Phase 4 Cart & Checkout Hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getOrderByIdempotencyKey.mockReset();
    mocks.getOrderByIdempotencyKey.mockResolvedValue(null);
    mocks.findCustomerByNationalPhone.mockReset();
    mocks.findCustomerByNationalPhone.mockResolvedValue(null);
    mocks.trackOrderPlaced.mockResolvedValue(undefined);
    mocks.queueEmailNotification.mockResolvedValue({ success: true });
  });

  describe("Guest checkout deterministic idempotency & zero orphan users", () => {
    it("derives the same deterministic guest ID across retries regardless of phone spacing", () => {
      const id1 = deriveDeterministicGuestId("+243 999 000 123", "idem-abc-1");
      const id2 = deriveDeterministicGuestId("+243999000123", "idem-abc-1");
      const id3 = deriveDeterministicGuestId("+243999000123", "idem-abc-2");

      expect(id1).toBe(id2);
      expect(id1).not.toBe(id3);
      expect(id1.startsWith("usr_guest_")).toBe(true);
    });

    it("does NOT create a guest user or insert an order when validation fails", async () => {
      mocks.buildOrderValidationContext.mockResolvedValueOnce(
        makeBaseContext({ isCustomerBlocked: true })
      );

      const res = await placeCustomerOrder({
        idempotencyKey: "11111111-1111-4111-8111-aaaaaaaaaaaa",
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 10",
        contactPhone: "+243999000123",
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
            expectedUnitPrice: 3500,
          },
        ],
        guestProfile: {
          name: "Amani Guest",
          phone: "+243999000123",
        },
      });

      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error.code).toBe("ACCOUNT_BLOCKED");
      }
      expect(mocks.insertOrderWithDetails).not.toHaveBeenCalled();
    });

    it("returns the existing order on guest retry without inserting a duplicate", async () => {
      const idemKey = "22222222-2222-4222-8222-bbbbbbbbbbbb";
      const guestId = deriveDeterministicGuestId("+243999000123", idemKey);

      mocks.buildOrderValidationContext.mockResolvedValueOnce(
        makeBaseContext({
          existingOrders: [
            {
              id: "existing-order-1",
              code: "ORD-20260615-1234",
              trackingToken: "tok-existing-1",
              idempotencyKey: idemKey,
              customerId: guestId,
            },
          ],
        })
      );

      const res = await placeCustomerOrder({
        idempotencyKey: idemKey,
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 10",
        contactPhone: "+243 999 000 123",
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
          },
        ],
        guestProfile: {
          name: "Amani Guest",
          phone: "+243 999 000 123",
        },
      });

      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value.orderId).toBe("existing-order-1");
        expect(res.value.trackingToken).toBe("tok-existing-1");
      }
      expect(mocks.insertOrderWithDetails).not.toHaveBeenCalled();
    });

    it("handles concurrent insert conflict gracefully without duplicate email or analytics", async () => {
      mocks.buildOrderValidationContext.mockResolvedValueOnce(makeBaseContext());
      mocks.insertOrderWithDetails.mockResolvedValueOnce({
        orderId: "concurrent-order-1",
        code: "ORD-20260615-9999",
        trackingToken: "tok-concurrent-1",
        wasDuplicate: true,
      });

      const res = await placeCustomerOrder({
        idempotencyKey: "33333333-3333-4333-8333-cccccccccccc",
        customerId: "user-auth-1",
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 10",
        contactPhone: "+243999000123",
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
          },
        ],
      });

      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value.orderId).toBe("concurrent-order-1");
        expect(res.value.code).toBe("ORD-20260615-9999");
      }
      expect(mocks.trackOrderPlaced).not.toHaveBeenCalled();
      expect(mocks.queueEmailNotification).not.toHaveBeenCalled();
    });
  });

  describe("Confirmation email uses server-validated prices", () => {
    it("sends server-validated unitPrice in confirmation email even when client omits expectedUnitPrice", async () => {
      mocks.buildOrderValidationContext.mockResolvedValueOnce(makeBaseContext());
      mocks.insertOrderWithDetails.mockResolvedValueOnce({
        orderId: "order-email-1",
        code: "ORD-20260615-7777",
        trackingToken: "tok-email-1",
        wasDuplicate: false,
      });
      mocks.getUserById.mockResolvedValueOnce({
        id: "user-auth-1",
        name: "Jean-Luc",
        email: "jeanluc@safihub.cd",
        isGuest: false,
      });

      const res = await placeCustomerOrder({
        idempotencyKey: "44444444-4444-4444-8444-dddddddddddd",
        customerId: "user-auth-1",
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 23",
        contactPhone: "+243999000123",
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
            // Intentionally omitted expectedUnitPrice
          },
        ],
      });

      expect(res.ok).toBe(true);
      expect(mocks.queueEmailNotification).toHaveBeenCalledTimes(1);
      const emailArgs = mocks.queueEmailNotification.mock.calls[0]?.[0];
      expect(emailArgs.items).toEqual([
        {
          name: "Chemise (Lavage & Repassage)",
          quantity: 2,
          priceCdf: 3500,
        },
      ]);
      expect(emailArgs.totalAmountCdf).toBe(9500); // 2 * 3500 + 2500 delivery
    });
  });

  describe("Server-side cart estimate & USD exchange rate", () => {
    it("computes subtotal, delivery fee, and USD equivalent from activeExchangeRate", async () => {
      mocks.buildOrderValidationContext.mockResolvedValueOnce(
        makeBaseContext({ activeExchangeRate: { rate: 2900, isCdfPerUsd: true } })
      );

      const res = await estimateCustomerCart(
        HOUSE_ID,
        [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
          },
        ],
        NEIGH_ID
      );

      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value.itemsTotal).toBe(7000);
        expect(res.value.deliveryFee).toBe(2500);
        expect(res.value.totalDue).toBe(9500);
        expect(res.value.exchangeRateCdfPerUsd).toBe(2900);
        expect(res.value.itemsSubtotalUsd.formatted).toBe("$2.41");
        expect(res.value.usdEquivalent.formatted).toBe("$3.28");
      }
    });

    it("returns structured HOUSE_NOT_FOUND code for unknown house", async () => {
      mocks.buildOrderValidationContext.mockResolvedValueOnce(
        makeBaseContext({ houses: new Map() })
      );

      const res = await estimateCustomerCart(HOUSE_ID, []);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error).toBe("HOUSE_NOT_FOUND");
      }
    });
  });

  describe("Server Bukavu relative date labels on pickup slots", () => {
    it("returns bukavuTodayDate and bukavuTomorrowDate from server referenceTime", async () => {
      const base = makeBaseContext();
      const slotContext: SlotAvailabilityContext = {
        houses: base.houses,
        neighborhoods: base.neighborhoods,
        houseCoverage: base.houseCoverage,
        zoneFees: base.zoneFees,
        houseHours: base.houseHours,
        houseClosures: base.houseClosures,
        courierShifts: base.courierShifts,
        courierZones: base.courierZones,
        bookedOrdersByDate: {},
        settings: {
          maxCoverageDistanceLevel: 3,
          leadTimeMinutes: 30,
        },
      };
      mocks.buildSlotAvailabilityContext.mockResolvedValueOnce(slotContext);

      // 2026-06-15 22:30 UTC = 2026-06-16 00:30 Africa/Lubumbashi (UTC+2)
      const res = await getCheckoutPickupSlots({
        houseId: HOUSE_ID,
        neighborhoodId: NEIGH_ID,
        referenceTime: new Date("2026-06-15T22:30:00.000Z"),
      });

      expect(res.bukavuTodayDate).toBe("2026-06-16");
      expect(res.bukavuTomorrowDate).toBe("2026-06-17");
    });
  });

  describe("Localized checkout validation error formatter", () => {
    it("maps structured ValidationFailure codes to localized checkout keys", () => {
      const t = (key: string, values?: Record<string, string | number>) =>
        values ? `${key}:${JSON.stringify(values)}` : key;

      expect(
        formatCheckoutValidationError({ code: "ACCOUNT_BLOCKED" }, "fr", t)
      ).toBe("accountBlocked");
      expect(
        formatCheckoutValidationError(
          { code: "OPEN_ORDER_CAP_EXCEEDED", details: { maxOpenOrders: 2 } },
          "fr",
          t
        )
      ).toBe('openOrderCapExceeded:{"max":2}');
      expect(
        formatCheckoutValidationError(
          {
            code: "MINIMUM_ORDER_NOT_MET",
            details: { minimumOrderAmount: 10000, missingAmount: 3000 },
          },
          "en",
          t
        )
      ).toBe('minOrderError:{"min":"10,000","missing":"3,000"}');
      expect(
        formatCheckoutValidationError(
          {
            code: "MINIMUM_ORDER_NOT_MET",
          },
          "en",
          t
        )
      ).toBe('minOrderError:{"min":"0","missing":"0"}');
      expect(
        formatCheckoutValidationError({ code: "PRICE_CHANGED" }, "sw", t)
      ).toBe("priceConfirmationNeeded");
      expect(
        formatCheckoutValidationError({ code: "CAPACITY_REACHED" }, "fr", t)
      ).toBe("capacityReached");
    });
  });

  describe("Guest checkout phone matching", () => {
    it("links order to matched existing customer and passes guestUser: undefined", async () => {
      mocks.findCustomerByNationalPhone.mockResolvedValueOnce({
        id: "usr_registered_99",
        name: "Jean Kabamba",
        isGuest: false,
      });
      mocks.buildOrderValidationContext.mockResolvedValueOnce(makeBaseContext());
      mocks.insertOrderWithDetails.mockResolvedValueOnce({
        orderId: "order-matched-1",
        code: "ORD-20260615-1111",
        trackingToken: "tok-matched-1",
        wasDuplicate: false,
      });
      mocks.getUserById.mockResolvedValueOnce({
        id: "usr_registered_99",
        name: "Jean Kabamba",
        email: "jean@safihub.cd",
        isGuest: false,
      });

      const res = await placeCustomerOrder({
        idempotencyKey: "55555555-5555-4555-8555-eeeeeeeeeeee",
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 50",
        contactPhone: "099 123 4567",
        guestProfile: { name: "", phone: "099 123 4567" },
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
            expectedUnitPrice: 3500,
          },
        ],
      });

      expect(res.ok).toBe(true);
      expect(mocks.findCustomerByNationalPhone).toHaveBeenCalledWith("991234567");
      const insertArgs = mocks.insertOrderWithDetails.mock.calls[0]?.[0];
      expect(insertArgs.guestUser).toBeUndefined();
      expect(insertArgs.order.customerId).toBe("usr_registered_99");
    });

    it("falls back to deterministic guest user when no customer matches phone", async () => {
      mocks.findCustomerByNationalPhone.mockResolvedValueOnce(null);
      mocks.buildOrderValidationContext.mockResolvedValueOnce(makeBaseContext());
      mocks.insertOrderWithDetails.mockResolvedValueOnce({
        orderId: "order-guest-1",
        code: "ORD-20260615-2222",
        trackingToken: "tok-guest-1",
        wasDuplicate: false,
      });

      const idemKey = "66666666-6666-4666-8666-ffffffffffff";
      const expectedGuestId = deriveDeterministicGuestId("0998887766", idemKey);

      const res = await placeCustomerOrder({
        idempotencyKey: idemKey,
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 55",
        contactPhone: "0998887766",
        guestProfile: { name: "Amina", phone: "0998887766" },
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
            expectedUnitPrice: 3500,
          },
        ],
      });

      expect(res.ok).toBe(true);
      const insertArgs = mocks.insertOrderWithDetails.mock.calls[0]?.[0];
      expect(insertArgs.order.customerId).toBe(expectedGuestId);
      expect(insertArgs.guestUser).toEqual({
        id: expectedGuestId,
        name: "Amina",
        phone: "0998887766",
      });
    });

    it("deduplicates cleanly on retry after guest profile creation", async () => {
      const idemKey = "77777777-7777-4777-8777-111111111111";
      const createdGuestId = deriveDeterministicGuestId("0998887766", idemKey);
      mocks.findCustomerByNationalPhone.mockResolvedValueOnce({
        id: createdGuestId,
        name: "Amina",
        isGuest: true,
      });
      mocks.buildOrderValidationContext.mockResolvedValueOnce(
        makeBaseContext({
          existingOrders: [
            {
              id: "existing-retry-order",
              code: "ORD-20260615-3333",
              trackingToken: "tok-retry-1",
              customerId: createdGuestId,
              idempotencyKey: idemKey,
            },
          ],
        })
      );

      const res = await placeCustomerOrder({
        idempotencyKey: idemKey,
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 55",
        contactPhone: "0998887766",
        guestProfile: { name: "Amina", phone: "0998887766" },
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
            expectedUnitPrice: 3500,
          },
        ],
      });

      expect(res).toEqual({
        ok: true,
        value: {
          orderId: "existing-retry-order",
          code: "ORD-20260615-3333",
          trackingToken: "tok-retry-1",
        },
      });
      expect(mocks.insertOrderWithDetails).not.toHaveBeenCalled();
    });

    it("reuses prior guest customerId on retry even if phone now matches a newly registered user", async () => {
      const idemKey = "88888888-8888-4888-8888-222222222222";
      const createdGuestId = deriveDeterministicGuestId("0998887766", idemKey);
      mocks.getOrderByIdempotencyKey.mockResolvedValueOnce({
        id: "existing-guest-order",
        code: "ORD-20260615-4444",
        trackingToken: "tok-retry-guest",
        customerId: createdGuestId,
        contactPhone: "0998887766",
      });
      mocks.findCustomerByNationalPhone.mockResolvedValueOnce({
        id: "usr_registered_new",
        name: "Amina New",
        isGuest: false,
      });
      mocks.buildOrderValidationContext.mockResolvedValueOnce(
        makeBaseContext({
          existingOrders: [
            {
              id: "existing-guest-order",
              code: "ORD-20260615-4444",
              trackingToken: "tok-retry-guest",
              customerId: createdGuestId,
              idempotencyKey: idemKey,
            },
          ],
        })
      );

      const res = await placeCustomerOrder({
        idempotencyKey: idemKey,
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 55",
        contactPhone: "0998887766",
        guestProfile: { name: "Amina", phone: "0998887766" },
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
            expectedUnitPrice: 3500,
          },
        ],
      });

      expect(res).toEqual({
        ok: true,
        value: {
          orderId: "existing-guest-order",
          code: "ORD-20260615-4444",
          trackingToken: "tok-retry-guest",
        },
      });
      expect(mocks.findCustomerByNationalPhone).not.toHaveBeenCalled();
      expect(mocks.insertOrderWithDetails).not.toHaveBeenCalled();
    });

    it("reuses prior matched customerId on retry even if phone lookup later returns null", async () => {
      const idemKey = "99999999-9999-4999-8999-333333333333";
      mocks.getOrderByIdempotencyKey.mockResolvedValueOnce({
        id: "existing-matched-order",
        code: "ORD-20260615-5555",
        trackingToken: "tok-retry-matched",
        customerId: "usr_registered_99",
        contactPhone: "+243 99 123 4567",
      });
      mocks.findCustomerByNationalPhone.mockResolvedValueOnce(null);
      mocks.buildOrderValidationContext.mockResolvedValueOnce(
        makeBaseContext({
          existingOrders: [
            {
              id: "existing-matched-order",
              code: "ORD-20260615-5555",
              trackingToken: "tok-retry-matched",
              customerId: "usr_registered_99",
              idempotencyKey: idemKey,
            },
          ],
        })
      );

      const res = await placeCustomerOrder({
        idempotencyKey: idemKey,
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 50",
        contactPhone: "0991234567",
        guestProfile: { name: "", phone: "0991234567" },
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
            expectedUnitPrice: 3500,
          },
        ],
      });

      expect(res).toEqual({
        ok: true,
        value: {
          orderId: "existing-matched-order",
          code: "ORD-20260615-5555",
          trackingToken: "tok-retry-matched",
        },
      });
      expect(mocks.findCustomerByNationalPhone).not.toHaveBeenCalled();
      expect(mocks.insertOrderWithDetails).not.toHaveBeenCalled();
    });

    it("does not reuse an order with the same idempotencyKey when both customerId and phone differ", async () => {
      const idemKey = "aaaaaaaa-aaaa-4aaa-8aaa-444444444444";
      mocks.getOrderByIdempotencyKey.mockResolvedValueOnce({
        id: "other-customer-order",
        code: "ORD-20260615-6666",
        trackingToken: "tok-other",
        customerId: "usr_someone_else",
        contactPhone: "0810000000",
      });
      mocks.findCustomerByNationalPhone.mockResolvedValueOnce(null);
      mocks.buildOrderValidationContext.mockResolvedValueOnce(makeBaseContext());
      mocks.insertOrderWithDetails.mockResolvedValueOnce({
        orderId: "new-guest-order",
        code: "ORD-20260615-7777",
        trackingToken: "tok-new-guest",
        wasDuplicate: false,
      });

      const expectedGuestId = deriveDeterministicGuestId("0998887766", idemKey);
      const res = await placeCustomerOrder({
        idempotencyKey: idemKey,
        houseId: HOUSE_ID,
        customerNeighborhoodId: NEIGH_ID,
        landmark: "Avenue Lumumba 55",
        contactPhone: "0998887766",
        guestProfile: { name: "Amina", phone: "0998887766" },
        pickupSlot: VALID_SLOT,
        items: [
          {
            houseItemId: HOUSE_ITEM_ID,
            serviceId: SERVICE_ID,
            itemId: ITEM_ID,
            fabricId: FABRIC_ID,
            quantity: 2,
            expectedUnitPrice: 3500,
          },
        ],
      });

      expect(res.ok).toBe(true);
      expect(mocks.findCustomerByNationalPhone).toHaveBeenCalledWith("998887766");
      const insertArgs = mocks.insertOrderWithDetails.mock.calls[0]?.[0];
      expect(insertArgs.order.customerId).toBe(expectedGuestId);
    });
  });
});
