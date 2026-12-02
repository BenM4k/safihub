export type PasskeyAddErrorKey =
  | "alreadyRegistered"
  | "cancelled"
  | "sessionRequired"
  | "rateLimited"
  | "invalidDomain"
  | "addError";

interface PasskeyErrorLike {
  code?: unknown;
  message?: unknown;
  status?: unknown;
}

/**
 * Maps Better Auth and `@simplewebauthn/browser` registration errors
 * to localized `auth.passkey.*` translation keys.
 */
export function resolvePasskeyAddErrorKey(
  error: PasskeyErrorLike | null | undefined
): PasskeyAddErrorKey {
  if (!error) return "addError";

  const errCode = typeof error.code === "string" ? error.code : "";
  const errMsg = typeof error.message === "string" ? error.message : "";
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
    errCode === "ERROR_INVALID_DOMAIN" ||
    errCode === "ERROR_INVALID_RP_ID" ||
    /securityerror|relying party|rp id|invalid domain|domain/i.test(errMsg)
  ) {
    return "invalidDomain";
  }

  return "addError";
}
