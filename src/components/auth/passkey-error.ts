export type PasskeyAddErrorKey =
  | "alreadyRegistered"
  | "cancelled"
  | "sessionRequired"
  | "rateLimited"
  | "invalidDomain"
  | "challengeExpired"
  | "addError";

interface PasskeyErrorLike {
  code?: unknown;
  message?: unknown;
  status?: unknown;
  body?: {
    code?: unknown;
    message?: unknown;
  } | null;
}

/**
 * Maps Better Auth and `@simplewebauthn/browser` registration errors
 * to localized `auth.passkey.*` translation keys.
 */
export function resolvePasskeyAddErrorKey(
  error: PasskeyErrorLike | null | undefined
): PasskeyAddErrorKey {
  if (!error) return "addError";

  const rawCode = error.code ?? error.body?.code;
  const rawMsg = error.message ?? error.body?.message;
  const errCode = typeof rawCode === "string" ? rawCode : "";
  const errMsg = typeof rawMsg === "string" ? rawMsg : "";
  const status = typeof error.status === "number" ? error.status : 0;

  if (errCode === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
    return "alreadyRegistered";
  }

  if (
    errCode === "ERROR_CEREMONY_ABORTED" ||
    errCode === "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY" ||
    /cancel|abort|not\s*allowed|timed\s*out/i.test(errMsg)
  ) {
    return "cancelled";
  }

  if (
    status === 401 ||
    errCode === "UNAUTHORIZED" ||
    errCode === "SESSION_REQUIRED"
  ) {
    return "sessionRequired";
  }

  if (status === 429 || errCode === "TOO_MANY_REQUESTS") {
    return "rateLimited";
  }

  if (
    errCode === "CHALLENGE_NOT_FOUND" ||
    /challenge\s+not\s+found/i.test(errMsg)
  ) {
    return "challengeExpired";
  }

  if (
    status === 403 ||
    errCode === "INVALID_ORIGIN" ||
    errCode === "MISSING_OR_NULL_ORIGIN" ||
    errCode === "ERROR_INVALID_DOMAIN" ||
    errCode === "ERROR_INVALID_RP_ID" ||
    /securityerror|relying party|rp id|invalid domain|invalid origin|origin|domain/i.test(
      errMsg
    )
  ) {
    return "invalidDomain";
  }

  return "addError";
}
