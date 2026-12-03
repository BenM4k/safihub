import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const {
  mockUpdateTag,
  mockRevalidatePath,
  mockGetCurrentUser,
  mockModerateReview,
} = vi.hoisted(() => ({
  mockUpdateTag: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockGetCurrentUser: vi.fn(),
  mockModerateReview: vi.fn(),
}));

vi.mock("next/cache", () => ({
  updateTag: mockUpdateTag,
  revalidatePath: mockRevalidatePath,
}));

vi.mock("next-intl/server", () => ({
  getTranslations: vi.fn().mockResolvedValue((key: string) => `errors.${key}`),
}));

vi.mock("@/services/auth", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/services/review", () => ({
  submitReview: vi.fn(),
  submitReviewReply: vi.fn(),
  reportReview: vi.fn(),
  moderateReview: mockModerateReview,
}));

import { moderateReviewAction } from "@/actions/review.actions";
import { CACHE_TAGS } from "@/lib/cache-tags";

describe("moderateReviewAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("expires housesList and the moderated review house tag after successful moderation", async () => {
    const adminUser = { id: "admin-1", role: "admin" };
    const reviewId = "11111111-1111-4111-8111-111111111111";
    const houseId = "22222222-2222-4222-8222-222222222222";
    const moderatedReview = {
      id: reviewId,
      houseId,
      status: "hidden",
    };

    mockGetCurrentUser.mockResolvedValue(adminUser);
    mockModerateReview.mockResolvedValue({ ok: true, value: moderatedReview });

    const res = await moderateReviewAction({
      reviewId,
      status: "hidden",
      reason: "Contains spam link",
    });

    expect(res).toEqual({ success: true, data: moderatedReview });
    expect(mockUpdateTag).toHaveBeenCalledTimes(2);
    expect(mockUpdateTag).toHaveBeenCalledWith(CACHE_TAGS.housesList);
    expect(mockUpdateTag).toHaveBeenCalledWith(CACHE_TAGS.house(houseId));
    expect(mockRevalidatePath).toHaveBeenCalledWith("/houses");
  });

  it("does not expire cache tags when moderation fails", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "admin-1", role: "admin" });
    mockModerateReview.mockResolvedValue({ ok: false, error: "NOT_FOUND" });

    const res = await moderateReviewAction({
      reviewId: "11111111-1111-4111-8111-111111111111",
      status: "hidden",
      reason: "Missing review",
    });

    expect(res.success).toBe(false);
    expect(mockUpdateTag).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });
});
