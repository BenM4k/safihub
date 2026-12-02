/**
 * Structured Better Auth & internal auth error-code mapping to safe translation
 * keys under `auth.validation.*`. Prevents brittle string matching and raw
 * backend error leakage.
 */
export const AUTH_ERROR_CODE_TO_KEY = {
  INVALID_EMAIL_OR_PASSWORD: "invalidCredentials",
  INVALID_PASSWORD: "invalidCredentials",
  EMAIL_NOT_VERIFIED: "emailNotVerified",
  BANNED_USER: "accountBlocked",
  ACCOUNT_BLOCKED: "accountBlocked",
  USER_ALREADY_EXISTS: "registrationFailed",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "registrationFailed",
  REGISTRATION_UNAVAILABLE: "registrationFailed",
  PHONE_OR_EMAIL_BLOCKED: "phoneBlocked",
  TOO_MANY_REQUESTS: "rateLimited",
  RATE_LIMITED: "rateLimited",
  INVALID_TOKEN: "invalidVerificationToken",
  TOKEN_EXPIRED: "invalidVerificationToken",
  PASSWORD_TOO_SHORT: "passwordMinLength",
  PASSWORD_TOO_LONG: "passwordTooLong",
  PASSKEY_NOT_FOUND: "passkeyFailed",
  AUTHENTICATION_FAILED: "passkeyFailed",
  FAILED_TO_VERIFY_REGISTRATION: "passkeyFailed",
  CHALLENGE_NOT_FOUND: "passkeyFailed",
  YOU_ARE_NOT_ALLOWED_TO_REGISTER_THIS_PASSKEY: "passkeyFailed",
  MISSING_RESPONSE: "captchaFailed",
  VERIFICATION_FAILED: "captchaFailed",
  CAPTCHA_VERIFICATION_FAILED: "captchaFailed",
  UNEXPECTED_ERROR: "captchaFailed",
  RESET_REQUEST_FAILED: "resetRequestFailed",
} as const;

export type AuthErrorCode = keyof typeof AUTH_ERROR_CODE_TO_KEY;
export type AuthValidationErrorKey =
  (typeof AUTH_ERROR_CODE_TO_KEY)[AuthErrorCode];

export function isAuthErrorCode(value: string): value is AuthErrorCode {
  return Object.prototype.hasOwnProperty.call(AUTH_ERROR_CODE_TO_KEY, value);
}

/**
 * Extracts a structured Better Auth error code from an APIError / unknown thrown value.
 */
export function extractBetterAuthErrorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;

  const maybeBody = (error as { body?: unknown }).body;
  if (maybeBody && typeof maybeBody === "object") {
    const bodyCode = (maybeBody as { code?: unknown }).code;
    if (typeof bodyCode === "string" && bodyCode.trim().length > 0) {
      return bodyCode.trim();
    }
  }

  const directCode = (error as { code?: unknown }).code;
  if (typeof directCode === "string" && directCode.trim().length > 0) {
    return directCode.trim();
  }

  return null;
}

/**
 * Maps a Better Auth error code or legacy error string to a safe key under
 * `auth.validation.*`. Handles trailing periods and unknown messages safely.
 */
export function resolveAuthErrorKey(
  codeOrMessage: string | null | undefined,
  fallback: AuthValidationErrorKey = "invalidCredentials"
): AuthValidationErrorKey {
  if (!codeOrMessage) return fallback;

  const trimmed = codeOrMessage.trim();
  if (isAuthErrorCode(trimmed)) {
    return AUTH_ERROR_CODE_TO_KEY[trimmed];
  }

  const normalized = trimmed.replace(/\.+$/, "").toLowerCase();
  if (
    normalized.includes("email_not_verified") ||
    normalized.includes("email not verified")
  ) {
    return "emailNotVerified";
  }
  if (
    normalized.includes("numéro de téléphone") &&
    normalized.includes("bloqué")
  ) {
    return "phoneBlocked";
  }
  if (
    normalized.includes("blocked") ||
    normalized.includes("banned") ||
    normalized.includes("bloqué")
  ) {
    return "accountBlocked";
  }
  if (
    normalized.includes("invalid email or password") ||
    normalized.includes("invalid credentials")
  ) {
    return "invalidCredentials";
  }
  if (
    normalized.includes("trop de tentatives") ||
    normalized.includes("too many requests") ||
    normalized.includes("rate limit")
  ) {
    return "rateLimited";
  }
  if (
    normalized.includes("invalid token") ||
    normalized.includes("expired") ||
    normalized.includes("token_expired")
  ) {
    return "invalidVerificationToken";
  }
  if (normalized.includes("already exists")) {
    return "registrationFailed";
  }

  return fallback;
}
