"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/services/auth";
import {
  rateLimitCoverageRequest,
  rateLimitCoverageRequestByIp,
  verifyTurnstileToken,
} from "@/services/abuse";
import { extractClientIp } from "@/lib/http/client-ip";
import { resolvePublicErrorKey } from "@/lib/errors/public-error-keys";
import { submitCoverageRequest } from "@/services/coverage/customer-coverage.service";

export interface CoverageActionState {
  success: boolean;
  message?: string;
  error?: string;
}

export async function submitCoverageRequestAction(
  _prevState: CoverageActionState,
  formData: FormData
): Promise<CoverageActionState> {
  const [tCoverage, tErrors, reqHeaders, user] = await Promise.all([
    getTranslations("coverage"),
    getTranslations("errors"),
    headers(),
    getCurrentUser(),
  ]);

  const phone = formData.get("phone")?.toString() || "";
  const neighborhoodId = formData.get("neighborhoodId")?.toString() || undefined;
  const neighborhoodText =
    formData.get("neighborhoodText")?.toString() || undefined;

  const clientIp = extractClientIp(reqHeaders) ?? "unknown";
  const ipLimit = await rateLimitCoverageRequestByIp(clientIp);
  if (!ipLimit.allowed) {
    return {
      success: false,
      error: tErrors("rateLimited"),
    };
  }

  const limit = await rateLimitCoverageRequest(clientIp, phone || "anon");
  if (!limit.allowed) {
    return {
      success: false,
      error: tErrors("rateLimited"),
    };
  }

  const captchaToken =
    formData.get("cf-turnstile-response")?.toString() ||
    formData.get("captchaToken")?.toString();
  const captchaRes = await verifyTurnstileToken({
    token: captchaToken,
    remoteIp: clientIp === "unknown" ? undefined : clientIp,
    expectedAction: "coverage-request",
  });
  if (!captchaRes.ok) {
    return {
      success: false,
      error: tErrors("captchaFailed"),
    };
  }

  const res = await submitCoverageRequest({
    phone,
    neighborhoodId,
    neighborhoodText,
    userId: user?.id,
  });

  if (!res.ok) {
    const key = resolvePublicErrorKey(res.error, "invalidInput");
    return {
      success: false,
      error: tErrors(key),
    };
  }

  revalidatePath("/coverage");
  revalidatePath("/admin/coverage");

  return {
    success: true,
    message: tCoverage("successDesc"),
  };
}
