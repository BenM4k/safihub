import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const {
  mockRevalidatePath,
  mockHeaders,
  mockGetCurrentUser,
  mockRateLimitTrackingMutation,
  mockCancelCustomerOrder,
  mockApproveCustomerPriceAdjustment,
  mockConfirmCustomerDeliverySlot,
  mockOpenCustomerOrderDispute,
} = vi.hoisted(() => ({
  mockRevalidatePath: vi.fn(),
  mockHeaders: vi.fn(),
  mockGetCurrentUser: vi.fn(),
  mockRateLimitTrackingMutation: vi.fn(),
  mockCancelCustomerOrder: vi.fn(),
  mockApproveCustomerPriceAdjustment: vi.fn(),
  mockConfirmCustomerDeliverySlot: vi.fn(),
  mockOpenCustomerOrderDispute: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({ get: vi.fn() }),
  headers: mockHeaders,
}));

vi.mock("next-intl/server", () => ({
  getLocale: vi.fn().mockResolvedValue("fr"),
  getTranslations: vi.fn().mockResolvedValue((key: string) => `t:${key}`),
}));

vi.mock("@/services/auth", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/services/abuse", () => ({
  rateLimitCheckout: vi.fn().mockResolvedValue({ allowed: true }),
  rateLimitTrackingMutation: mockRateLimitTrackingMutation,
}));

vi.mock("@/services/order", () => ({
  cancelCustomerOrder: mockCancelCustomerOrder,
  approveCustomerPriceAdjustment: mockApproveCustomerPriceAdjustment,
  declineCustomerPriceAdjustment: vi.fn(),
  confirmCustomerDeliverySlot: mockConfirmCustomerDeliverySlot,
  openCustomerOrderDispute: mockOpenCustomerOrderDispute,
  estimateCustomerCart: vi.fn(),
  getCheckoutPickupSlots: vi.fn(),
  placeCustomerOrder: vi.fn(),
  reorderPastOrder: vi.fn(),
}));

import {
  approvePriceAdjustmentAction,
  cancelOrderAction,
  confirmDeliverySlotAction,
  openDisputeAction,
} from "../customer-order.actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Phase 5 — customer-order.actions boundary hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(new Headers({ "cf-connecting-ip": "198.51.100.10" }));
    mockRateLimitTrackingMutation.mockResolvedValue({ allowed: true });
    mockGetCurrentUser.mockResolvedValue({ id: "usr_cust_1", role: "customer" });
  });

  it("cancelOrderAction rejects non-UUID orderId without hitting service", async () => {
    const res = await cancelOrderAction("not-a-uuid");
    expect(res).toEqual({ success: false, error: "t:invalidOrderId" });
    expect(mockCancelCustomerOrder).not.toHaveBeenCalled();
  });

  it("openDisputeAction rejects oversized description (> 2000 chars) and short description (< 5 chars)", async () => {
    const tooShort = new FormData();
    tooShort.set("type", "loss");
    tooShort.set("description", "abc");

    const resShort = await openDisputeAction(VALID_UUID, tooShort);
    expect(resShort).toEqual({ success: false, error: "t:invalidInput" });

    const tooLong = new FormData();
    tooLong.set("type", "damage");
    tooLong.set("description", "x".repeat(2001));

    const resLong = await openDisputeAction(VALID_UUID, tooLong);
    expect(resLong).toEqual({ success: false, error: "t:invalidInput" });
    expect(mockOpenCustomerOrderDispute).not.toHaveBeenCalled();
  });

  it("approvePriceAdjustmentAction enforces rateLimitTrackingMutation on tracking_link mutations", async () => {
    mockRateLimitTrackingMutation.mockResolvedValueOnce({ allowed: false });

    const res = await approvePriceAdjustmentAction(
      VALID_UUID,
      "tracking_link",
      "trk_guest_token_123"
    );

    expect(mockRateLimitTrackingMutation).toHaveBeenCalledWith(
      "198.51.100.10",
      "trk_guest_token_123"
    );
    expect(res).toEqual({ success: false, error: "t:rateLimited" });
    expect(mockApproveCustomerPriceAdjustment).not.toHaveBeenCalled();
  });

  it("confirmDeliverySlotAction enforces tracking rate limit and delegates server-clock slot confirmation", async () => {
    mockConfirmCustomerDeliverySlot.mockResolvedValueOnce({ ok: true, value: undefined });

    const res = await confirmDeliverySlotAction(
      VALID_UUID,
      "tracking_link",
      "trk_guest_token_123"
    );

    expect(mockRateLimitTrackingMutation).toHaveBeenCalledWith(
      "198.51.100.10",
      "trk_guest_token_123"
    );
    expect(mockConfirmCustomerDeliverySlot).toHaveBeenCalledWith(
      VALID_UUID,
      "usr_cust_1",
      undefined,
      "tracking_link",
      "trk_guest_token_123"
    );
    expect(res).toEqual({ success: true });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/track/trk_guest_token_123");
  });
});
