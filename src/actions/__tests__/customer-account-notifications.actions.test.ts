import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const {
  mockRevalidatePath,
  mockUpdateTag,
  mockGetCurrentUser,
  mockGetCachedNeighborhoods,
  mockUpdateCustomerProfileInfo,
  mockAddCustomerAddress,
  mockEditCustomerAddress,
  mockRemoveCustomerAddress,
  mockMakeDefaultCustomerAddress,
  mockMarkAsRead,
  mockGetNotificationById,
} = vi.hoisted(() => ({
  mockRevalidatePath: vi.fn(),
  mockUpdateTag: vi.fn(),
  mockGetCurrentUser: vi.fn(),
  mockGetCachedNeighborhoods: vi.fn(),
  mockUpdateCustomerProfileInfo: vi.fn(),
  mockAddCustomerAddress: vi.fn(),
  mockEditCustomerAddress: vi.fn(),
  mockRemoveCustomerAddress: vi.fn(),
  mockMakeDefaultCustomerAddress: vi.fn(),
  mockMarkAsRead: vi.fn(),
  mockGetNotificationById: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
  updateTag: mockUpdateTag,
}));

vi.mock("next-intl/server", () => ({
  getTranslations: vi.fn().mockResolvedValue((key: string) => `t:${key}`),
}));

vi.mock("@/services/auth", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/lib/cached-data", () => ({
  getCachedNeighborhoods: mockGetCachedNeighborhoods,
}));

vi.mock("@/services/customer/account.service", () => ({
  updateCustomerProfileInfo: mockUpdateCustomerProfileInfo,
  addCustomerAddress: mockAddCustomerAddress,
  editCustomerAddress: mockEditCustomerAddress,
  removeCustomerAddress: mockRemoveCustomerAddress,
  makeDefaultCustomerAddress: mockMakeDefaultCustomerAddress,
}));

vi.mock("@/dal", () => ({
  createNotification: vi.fn(),
  createNotificationIdempotent: vi.fn(),
  getNotificationsByUser: vi.fn(),
  getNotificationById: mockGetNotificationById,
  markNotificationAsRead: mockMarkAsRead,
  markAllNotificationsAsRead: vi.fn(),
}));

import {
  createAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
  updateAddressAction,
  updateProfileAction,
} from "../customer-account.actions";
import { markNotificationReadAction } from "../notifications.actions";
import { getNotification } from "@/services/notifications/notifications.service";
import { CACHE_TAGS } from "@/lib/cache-tags";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";
const VALID_ADDR_UUID = "22222222-2222-4222-8222-222222222222";

describe("Phase 6 — Account & Notifications Actions + Ownership", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCurrentUser.mockResolvedValue({ id: "usr_cust_1", role: "customer" });
    mockGetCachedNeighborhoods.mockResolvedValue([
      {
        id: VALID_UUID,
        name: "Ndendere",
        zoneId: "zone_1",
        status: "served",
      },
      {
        id: VALID_ADDR_UUID,
        name: "Bagira Haut",
        zoneId: "zone_2",
        status: "not_served",
      },
    ]);
  });

  it("updateProfileAction rejects short name and invalid phone via Zod", async () => {
    const badName = new FormData();
    badName.set("name", "A");
    badName.set("contactPhone", "+243991234567");
    expect(await updateProfileAction({ success: false }, badName)).toEqual({
      success: false,
      error: "t:nameRequired",
    });

    const badPhone = new FormData();
    badPhone.set("name", "Jean Bahati");
    badPhone.set("contactPhone", "invalid-phone!!");
    expect(await updateProfileAction({ success: false }, badPhone)).toEqual({
      success: false,
      error: "t:phoneRequired",
    });
    expect(mockUpdateCustomerProfileInfo).not.toHaveBeenCalled();
  });

  it("updateProfileAction calls updateTag(CACHE_TAGS.userSession) on success", async () => {
    mockUpdateCustomerProfileInfo.mockResolvedValue({ ok: true, value: undefined });
    const fd = new FormData();
    fd.set("name", "Jean Bahati");
    fd.set("contactPhone", "+243991234567");

    expect(await updateProfileAction({ success: false }, fd)).toEqual({
      success: true,
      message: "t:profileSuccess",
    });
    expect(mockUpdateTag).toHaveBeenCalledWith(CACHE_TAGS.userSession("usr_cust_1"));
    expect(mockRevalidatePath).toHaveBeenCalledWith("/account");
  });

  it("createAddressAction rejects non-UUID neighborhood, short landmark, and unserved neighborhoods", async () => {
    const badNeighborhood = new FormData();
    badNeighborhood.set("neighborhoodId", "not-a-uuid");
    badNeighborhood.set("landmark", "Avenue Patrice Lumumba 12");
    badNeighborhood.set("phone", "+243991234567");
    expect(await createAddressAction({ success: false }, badNeighborhood)).toEqual({
      success: false,
      error: "t:neighborhoodRequired",
    });

    const shortLandmark = new FormData();
    shortLandmark.set("neighborhoodId", VALID_UUID);
    shortLandmark.set("landmark", "X");
    shortLandmark.set("phone", "+243991234567");
    expect(await createAddressAction({ success: false }, shortLandmark)).toEqual({
      success: false,
      error: "t:landmarkRequired",
    });

    const unservedNeighborhood = new FormData();
    unservedNeighborhood.set("neighborhoodId", VALID_ADDR_UUID);
    unservedNeighborhood.set("landmark", "Avenue Principale 10");
    unservedNeighborhood.set("phone", "+243991234567");
    expect(
      await createAddressAction({ success: false }, unservedNeighborhood)
    ).toEqual({
      success: false,
      error: "t:neighborhoodNotServed",
    });
    expect(mockAddCustomerAddress).not.toHaveBeenCalled();
  });

  it("updateAddressAction, deleteAddressAction, and setDefaultAddressAction reject non-UUID addressId", async () => {
    const fd = new FormData();
    fd.set("landmark", "Nouveau repère");

    expect(await updateAddressAction("bad-id", fd)).toEqual({
      success: false,
      error: "t:invalidInput",
    });
    expect(await deleteAddressAction("bad-id")).toEqual({
      success: false,
      error: "t:invalidInput",
    });
    expect(await setDefaultAddressAction("bad-id")).toEqual({
      success: false,
      error: "t:invalidInput",
    });
    expect(mockEditCustomerAddress).not.toHaveBeenCalled();
    expect(mockRemoveCustomerAddress).not.toHaveBeenCalled();
    expect(mockMakeDefaultCustomerAddress).not.toHaveBeenCalled();
  });

  it("markNotificationReadAction rejects non-UUID notificationId before touching DAL", async () => {
    const res = await markNotificationReadAction("not-a-uuid");
    expect(res).toEqual({ ok: false, error: "t:invalidInput" });
    expect(mockMarkAsRead).not.toHaveBeenCalled();
  });

  it("getNotification enforces ownership and blocks cross-user access", async () => {
    mockGetNotificationById.mockResolvedValueOnce({
      id: VALID_UUID,
      userId: "usr_other",
      body: "Secret alert",
    });

    const denied = await getNotification(VALID_UUID, "usr_cust_1");
    expect(denied.ok).toBe(false);
    if (!denied.ok) {
      expect(denied.error).toBe("FORBIDDEN");
    }

    mockGetNotificationById.mockResolvedValueOnce({
      id: VALID_UUID,
      userId: "usr_cust_1",
      body: "Owned alert",
    });

    const allowed = await getNotification(VALID_UUID, "usr_cust_1");
    expect(allowed.ok).toBe(true);
    if (allowed.ok) {
      expect(allowed.value?.id).toBe(VALID_UUID);
    }
  });
});
