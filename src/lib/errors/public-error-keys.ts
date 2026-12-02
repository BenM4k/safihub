/**
 * Structured error codes returned by public/customer services so Server Actions
 * and UI leaves can resolve localized messages via `next-intl` without ever
 * leaking raw database, Drizzle, PostGIS, or R2 SDK error strings.
 */
export const PUBLIC_ERROR_CODE_TO_KEY = {
  GENERIC: "generic",
  UNAUTHORIZED: "unauthorized",
  FORBIDDEN: "forbidden",
  NOT_FOUND: "notFoundTitle",
  NETWORK_ERROR: "networkError",
  RATE_LIMITED: "rateLimited",
  INVALID_INPUT: "invalidInput",
  INVALID_PHONE: "invalidPhone",
  INVALID_EMAIL: "invalidEmail",
  INVALID_NEIGHBORHOOD: "invalidNeighborhood",
  INVALID_ORDER_ID: "invalidOrderId",
  INVALID_TOKEN: "invalidToken",
  SERVICE_UNAVAILABLE: "serviceUnavailable",
  CAPTCHA_VERIFICATION_FAILED: "captchaFailed",
  ORDER_NOT_DELIVERED: "orderNotDelivered",
  DUPLICATE_REVIEW: "duplicateReview",
  DUPLICATE_REVIEW_REPLY: "duplicateReviewReply",
  MODERATION_REASON_REQUIRED: "moderationReasonRequired",
} as const;

export type PublicErrorCode = keyof typeof PUBLIC_ERROR_CODE_TO_KEY;
export type PublicErrorTranslationKey =
  (typeof PUBLIC_ERROR_CODE_TO_KEY)[PublicErrorCode];

export function isPublicErrorCode(value: string): value is PublicErrorCode {
  return Object.prototype.hasOwnProperty.call(PUBLIC_ERROR_CODE_TO_KEY, value);
}

/**
 * Maps a service error code (or unknown raw error string) to a safe key under
 * the `errors` next-intl namespace. Unknown raw strings always fall back to `"generic"`.
 */
export function resolvePublicErrorKey(
  codeOrMessage: string | null | undefined,
  fallback: PublicErrorTranslationKey = "generic"
): PublicErrorTranslationKey {
  if (!codeOrMessage) return fallback;
  if (isPublicErrorCode(codeOrMessage)) {
    return PUBLIC_ERROR_CODE_TO_KEY[codeOrMessage];
  }
  return fallback;
}
