"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { getCurrentUser } from "@/services/auth";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { resolvePublicErrorKey } from "@/lib/errors/public-error-keys";
import {
  submitReview,
  submitReviewReply,
  reportReview,
  moderateReview,
} from "@/services/review";

const SubmitReviewSchema = z.object({
  orderId: z.string().uuid(),
  houseId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  ratingQuality: z.number().int().min(1).max(5).optional().nullable(),
  ratingPunctuality: z.number().int().min(1).max(5).optional().nullable(),
  ratingCare: z.number().int().min(1).max(5).optional().nullable(),
  ratingValue: z.number().int().min(1).max(5).optional().nullable(),
  comment: z.string().max(1000).optional().nullable(),
  photos: z
    .array(
      z
        .string()
        .url()
        .refine(
          (u) =>
            u.startsWith("https://") ||
            u.startsWith("http://") ||
            u.startsWith("/api/storage/")
        )
    )
    .max(3)
    .optional(),
});

const SubmitReplySchema = z.object({
  reviewId: z.string().uuid(),
  houseId: z.string().uuid(),
  text: z.string().trim().min(1).max(500),
});

const ReportReviewSchema = z.object({
  reviewId: z.string().uuid(),
  reason: z.string().trim().min(1).max(300),
});

const ModerateReviewSchema = z.object({
  reviewId: z.string().uuid(),
  status: z.enum(["published", "hidden", "pending"]),
  reason: z.string().trim().min(1).max(500),
});

export async function submitReviewAction(rawInput: unknown) {
  const tErrors = await getTranslations("errors");
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: tErrors("unauthorized") };
  }

  const parsed = SubmitReviewSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const res = await submitReview(user.id, parsed.data);
  if (!res.ok) {
    const key = resolvePublicErrorKey(res.error, "generic");
    return { success: false, error: tErrors(key) };
  }

  revalidateTag(CACHE_TAGS.housesList, "max");
  revalidateTag(CACHE_TAGS.house(parsed.data.houseId), "max");
  revalidatePath(`/houses`);
  return { success: true, data: res.value };
}

export async function submitReviewReplyAction(rawInput: unknown) {
  const tErrors = await getTranslations("errors");
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: tErrors("unauthorized") };
  }

  const parsed = SubmitReplySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const res = await submitReviewReply(user.id, user.role, parsed.data);
  if (!res.ok) {
    const key = resolvePublicErrorKey(res.error, "generic");
    return { success: false, error: tErrors(key) };
  }

  revalidateTag(CACHE_TAGS.housesList, "max");
  revalidateTag(CACHE_TAGS.house(parsed.data.houseId), "max");
  revalidatePath(`/houses`);
  return { success: true, data: res.value };
}

export async function reportReviewAction(rawInput: unknown) {
  const tErrors = await getTranslations("errors");
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: tErrors("unauthorized") };
  }

  const parsed = ReportReviewSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const res = await reportReview(user.id, parsed.data);
  if (!res.ok) {
    const key = resolvePublicErrorKey(res.error, "generic");
    return { success: false, error: tErrors(key) };
  }

  return { success: true, data: res.value };
}

export async function moderateReviewAction(rawInput: unknown) {
  const tErrors = await getTranslations("errors");
  const user = await getCurrentUser({ fresh: true });
  if (!user || user.role !== "admin") {
    return { success: false, error: tErrors("forbidden") };
  }

  const parsed = ModerateReviewSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const res = await moderateReview(user, parsed.data);
  if (!res.ok) {
    const key = resolvePublicErrorKey(res.error, "generic");
    return { success: false, error: tErrors(key) };
  }

  revalidateTag(CACHE_TAGS.housesList, "max");
  revalidatePath(`/houses`);
  return { success: true, data: res.value };
}
