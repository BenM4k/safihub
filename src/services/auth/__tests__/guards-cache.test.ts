import { beforeEach, describe, expect, it, vi } from "vitest";

type AnyCachedFn = (...args: never[]) => unknown;

const requestStoreState = vi.hoisted(() => ({
  requestId: 0,
  caches: new Map<number, Map<AnyCachedFn, Map<string, unknown>>>(),
  mockGetSession: vi.fn(),
  mockHeaders: vi.fn(),
  mockCookies: vi.fn(),
  mockGetHouseBySlug: vi.fn(),
  mockGetUserHouseMemberRole: vi.fn(),
  mockGetUserHouseMemberships: vi.fn(),
}));

function resetSimulatedRequest(): void {
  requestStoreState.requestId += 1;
  requestStoreState.caches.set(requestStoreState.requestId, new Map());
}

vi.mock("server-only", () => ({}));

vi.mock("react", () => ({
  cache: <T extends (...args: never[]) => unknown>(fn: T): T => {
    return ((...args: Parameters<T>): ReturnType<T> => {
      const reqMap =
        requestStoreState.caches.get(requestStoreState.requestId) ??
        new Map<AnyCachedFn, Map<string, unknown>>();
      requestStoreState.caches.set(requestStoreState.requestId, reqMap);

      let fnMap = reqMap.get(fn);
      if (!fnMap) {
        fnMap = new Map<string, unknown>();
        reqMap.set(fn, fnMap);
      }

      const key = JSON.stringify(args);
      if (fnMap.has(key)) {
        return fnMap.get(key) as ReturnType<T>;
      }

      const result = fn(...args);
      fnMap.set(key, result);
      return result as ReturnType<T>;
    }) as T;
  },
}));

vi.mock("next/headers", () => ({
  headers: requestStoreState.mockHeaders,
  cookies: requestStoreState.mockCookies,
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock("../auth", () => ({
  auth: {
    api: {
      getSession: requestStoreState.mockGetSession,
    },
  },
}));

vi.mock("@/dal", () => ({
  getHouseBySlug: requestStoreState.mockGetHouseBySlug,
  getUserHouseMemberRole: requestStoreState.mockGetUserHouseMemberRole,
  getUserHouseMemberships: requestStoreState.mockGetUserHouseMemberships,
}));

import { requireHouseAccess } from "../guards";

describe("requireHouseAccess per-request React cache memoization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetSimulatedRequest();

    requestStoreState.mockHeaders.mockResolvedValue(new Headers());
    requestStoreState.mockCookies.mockResolvedValue({ get: vi.fn() });
    requestStoreState.mockGetSession.mockResolvedValue({
      user: {
        id: "user_house_1",
        email: "partner@safihub.cd",
        name: "Partner User",
        role: "house",
        status: "active",
        banned: false,
        emailVerified: true,
        isGuest: false,
        contactPhone: null,
        mustChangePassword: false,
      },
      session: {
        id: "sess_1",
        userId: "user_house_1",
        expiresAt: new Date("2030-01-01T00:00:00Z"),
      },
    });
    requestStoreState.mockGetHouseBySlug.mockImplementation(
      async (slug: string) => ({
        id: `house_${slug}`,
        slug,
      })
    );
    requestStoreState.mockGetUserHouseMemberRole.mockResolvedValue("owner");
    requestStoreState.mockGetUserHouseMemberships.mockResolvedValue([]);
  });

  it("deduplicates getHouseBySlug and getUserHouseMemberRole within the same request", async () => {
    const first = await requireHouseAccess({ houseSlug: "atelier-bukavu" });
    const second = await requireHouseAccess({ houseSlug: "atelier-bukavu" });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.value.houseId).toBe("house_atelier-bukavu");
      expect(first.value.memberRole).toBe("owner");
      expect(second.value.houseId).toBe("house_atelier-bukavu");
      expect(second.value.memberRole).toBe("owner");
    }

    expect(requestStoreState.mockGetSession).toHaveBeenCalledTimes(1);
    expect(requestStoreState.mockGetHouseBySlug).toHaveBeenCalledTimes(1);
    expect(requestStoreState.mockGetHouseBySlug).toHaveBeenCalledWith(
      "atelier-bukavu"
    );
    expect(requestStoreState.mockGetUserHouseMemberRole).toHaveBeenCalledTimes(
      1
    );
    expect(requestStoreState.mockGetUserHouseMemberRole).toHaveBeenCalledWith(
      "user_house_1",
      "house_atelier-bukavu"
    );
  });

  it("re-queries DAL on a new simulated request or for a different houseSlug", async () => {
    await requireHouseAccess({ houseSlug: "atelier-bukavu" });
    await requireHouseAccess({ houseSlug: "atelier-bagira" });

    expect(requestStoreState.mockGetHouseBySlug).toHaveBeenCalledTimes(2);
    expect(requestStoreState.mockGetUserHouseMemberRole).toHaveBeenCalledTimes(
      2
    );

    resetSimulatedRequest();

    await requireHouseAccess({ houseSlug: "atelier-bukavu" });

    expect(requestStoreState.mockGetSession).toHaveBeenCalledTimes(2);
    expect(requestStoreState.mockGetHouseBySlug).toHaveBeenCalledTimes(3);
    expect(requestStoreState.mockGetUserHouseMemberRole).toHaveBeenCalledTimes(
      3
    );
  });
});
