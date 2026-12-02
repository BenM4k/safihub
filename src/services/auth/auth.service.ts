import "server-only";
import { revalidateTag } from "next/cache";
import { auth } from "./auth";
import {
  blockUserAccount,
  clearUserMustChangePassword,
  createGuestUser,
  getUserByEmail,
  getUserById,
  getUserHouseMemberships,
  isPhoneOrEmailBlocked,
  mergeGuestUser,
  recordConsent,
  setUserPasswordCredential,
  unblockUserAccount,
  updateUserRole,
  type GuestMergeResult,
} from "@/dal";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { extractBetterAuthErrorCode } from "@/lib/errors/auth-errors";
import {
  clearLoginRateLimit,
  rateLimitLogin,
  rateLimitPasswordReset,
  rateLimitRegistration,
} from "@/services/abuse";
import { err, ok, type Result } from "@/lib/result";
import { clearSessionMemoryCache, getRoleDefaultRedirect } from "./guards";
import type { UserRole } from "./permissions";

/**
 * Extracts the client IP only from headers overwritten by the trusted edge proxy
 * (Cloudflare / Vercel / reverse proxy), never trusting client-spoofable leftmost
 * `x-forwarded-for` values.
 */
export function extractClientIp(headers?: Headers): string | undefined {
  if (!headers) return undefined;
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const vercelIp = headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelIp) return vercelIp;
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return undefined;
}

function withCaptchaHeader(
  headers: Headers | undefined,
  captchaToken: string | undefined
): Headers | undefined {
  const token = captchaToken?.trim();
  if (!token) return headers;
  const cloned = new Headers(headers);
  cloned.set("x-captcha-response", token);
  return cloned;
}

function safeRevalidateAuthCache(userId?: string): void {
  clearSessionMemoryCache();
  try {
    revalidateTag(CACHE_TAGS.authSessions, "max");
    if (userId) {
      revalidateTag(CACHE_TAGS.userSession(userId), "max");
    }
  } catch {
    // No-op outside Next.js request context (e.g. unit tests)
  }
}


export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
  phone: string;
  consent: boolean;
  photoConsent?: boolean;
  headers?: Headers;
  captchaToken?: string;
}

export interface LoginUserInput {
  email: string;
  password: string;
  headers?: Headers;
  captchaToken?: string;
}

export interface RequestPasswordResetInput {
  email: string;
  redirectTo?: string;
  headers?: Headers;
  captchaToken?: string;
}

export interface ResetPasswordInput {
  token: string;
  newPassword: string;
  headers?: Headers;
}

export interface AdminResetPasswordInput {
  adminUserId: string;
  targetUserId: string;
  newPassword: string;
  headers?: Headers;
}

export interface AdminCreateGuestInput {
  adminUserId: string;
  name?: string;
  phone: string;
}

export interface AdminMergeGuestInput {
  adminUserId: string;
  guestUserId: string;
  targetUserId: string;
}

/**
 * Registers a new customer account with credentials, contactPhone, and consent audit entries.
 */
export async function registerCustomer(
  input: RegisterUserInput
): Promise<Result<{ user: Record<string, unknown>; token?: string | null }>> {
  if (!input.consent) {
    return err("Consent to Terms and Privacy Policy is required to register.");
  }

  const normalizedEmail = input.email.toLowerCase().trim();
  const normalizedPhone = input.phone.trim();
  const normalizedName = input.name.trim();

  // Task 10.1: Rate limiting on registration (email-only + optional edge IP)
  const clientIp = extractClientIp(input.headers);
  const emailRateLimit = await rateLimitRegistration(normalizedEmail);
  if (!emailRateLimit.allowed) {
    return err("RATE_LIMITED");
  }
  if (clientIp) {
    const ipRateLimit = await rateLimitRegistration(normalizedEmail, clientIp);
    if (!ipRateLimit.allowed) {
      return err("RATE_LIMITED");
    }
  }

  // Task 10.1: Check if this phone number or email is blocked (blocked phone/email cannot re-register)
  const isBlocked = await isPhoneOrEmailBlocked({
    phone: normalizedPhone,
    email: normalizedEmail,
  });
  if (isBlocked) {
    return err(
      "Ce numéro de téléphone ou cette adresse email est bloqué. Impossible de créer un compte."
    );
  }

  // Check if a registered user with this email already exists
  const existingUser = await getUserByEmail(normalizedEmail);
  if (existingUser && !existingUser.isGuest) {
    return err("A registered account with this email address already exists.");
  }

  try {
    const authResult = await auth.api.signUpEmail({
      body: {
        email: normalizedEmail,
        password: input.password,
        name: normalizedName,
        contactPhone: normalizedPhone,
      },
      headers: withCaptchaHeader(input.headers, input.captchaToken),
    });

    if (!authResult || !authResult.user) {
      return err("Failed to create account credentials.");
    }

    const userId = authResult.user.id;

    // Record required legal consents (Terms of Service & Privacy Policy)
    const termsConsent = await recordConsent({
      userId,
      document: "terms",
      version: "1.0",
    });
    if (!termsConsent.ok) {
      console.error("Failed to record terms consent for user", userId, termsConsent.error);
      return err("Failed to record required legal consent.");
    }

    const privacyConsent = await recordConsent({
      userId,
      document: "privacy",
      version: "1.0",
    });
    if (!privacyConsent.ok) {
      console.error("Failed to record privacy consent for user", userId, privacyConsent.error);
      return err("Failed to record required legal consent.");
    }

    if (input.photoConsent) {
      const photosConsent = await recordConsent({
        userId,
        document: "photos",
        version: "1.0",
      });
      if (!photosConsent.ok) {
        console.error("Failed to record photos consent for user", userId, photosConsent.error);
        return err("Failed to record photo consent.");
      }
    }

    return ok({
      user: authResult.user as unknown as Record<string, unknown>,
      token: authResult.token,
    });
  } catch (error) {
    const code = extractBetterAuthErrorCode(error);
    if (code) return err(code);
    return err(
      error instanceof Error ? error.message : "REGISTRATION_UNAVAILABLE"
    );
  }
}

/**
 * Authenticates an existing user via email and password credentials.
 */
export async function loginCustomer(
  input: LoginUserInput
): Promise<
  Result<{
    user: Record<string, unknown>;
    token?: string | null;
    mustChangePassword: boolean;
    role: UserRole;
  }>
> {
  const normalizedEmail = input.email.toLowerCase().trim();
  const clientIp = extractClientIp(input.headers);

  // Task 10.1: Rate limiting on login (always enforce email-only bucket + edge IP bucket when available)
  const emailRateLimit = await rateLimitLogin(normalizedEmail);
  if (!emailRateLimit.allowed) {
    return err("RATE_LIMITED");
  }
  if (clientIp) {
    const ipRateLimit = await rateLimitLogin(normalizedEmail, clientIp);
    if (!ipRateLimit.allowed) {
      return err("RATE_LIMITED");
    }
  }

  try {
    const authResult = await auth.api.signInEmail({
      body: {
        email: normalizedEmail,
        password: input.password,
      },
      headers: withCaptchaHeader(input.headers, input.captchaToken),
    });

    if (!authResult || !authResult.user) {
      return err("INVALID_EMAIL_OR_PASSWORD");
    }

    const userRecord = await getUserById(authResult.user.id);
    if (userRecord && (userRecord.status === "blocked" || userRecord.banned)) {
      return err("Account is blocked. Please contact support.");
    }
    if (userRecord && !userRecord.isGuest && !userRecord.emailVerified) {
      return err("EMAIL_NOT_VERIFIED");
    }

    await clearLoginRateLimit(normalizedEmail);
    if (clientIp) {
      await clearLoginRateLimit(normalizedEmail, clientIp);
    }

    const role = ((userRecord?.role as UserRole | null) ?? "customer") as UserRole;
    return ok({
      user: authResult.user as unknown as Record<string, unknown>,
      token: authResult.token,
      mustChangePassword: Boolean(userRecord?.mustChangePassword),
      role,
    });
  } catch (error) {
    const code = extractBetterAuthErrorCode(error);
    if (code === "BANNED_USER" || code === "ACCOUNT_BLOCKED") {
      return err("Account is blocked. Please contact support.");
    }
    if (code) return err(code);
    const msg = error instanceof Error ? error.message : "";
    if (
      msg.includes("EMAIL_NOT_VERIFIED") ||
      msg.includes("Email not verified") ||
      msg.includes("email_not_verified")
    ) {
      return err("EMAIL_NOT_VERIFIED");
    }
    if (
      msg.includes("blocked") ||
      msg.includes("banned") ||
      msg.includes("BANNED_USER") ||
      msg.includes("FORBIDDEN")
    ) {
      return err("ACCOUNT_BLOCKED");
    }
    return err("INVALID_EMAIL_OR_PASSWORD");
  }
}

/**
 * Signs out the current user session.
 */
export async function logoutCustomer(headers?: Headers): Promise<Result<boolean>> {
  try {
    if (headers) {
      await auth.api.signOut({
        headers,
      });
    }
    safeRevalidateAuthCache();
    return ok(true);
  } catch {
    safeRevalidateAuthCache();
    return ok(true);
  }
}

/**
 * Requests a password reset email link for the specified email address.
 */
export async function requestPasswordReset(
  input: RequestPasswordResetInput
): Promise<Result<{ sent: boolean }>> {
  const normalizedEmail = input.email.toLowerCase().trim();
  const clientIp = extractClientIp(input.headers) ?? "unknown";
  const limit = await rateLimitPasswordReset(clientIp, normalizedEmail);
  if (!limit.allowed) {
    return err("RATE_LIMITED");
  }

  try {
    await auth.api.requestPasswordReset({
      body: {
        email: normalizedEmail,
        redirectTo: input.redirectTo,
      },
      headers: withCaptchaHeader(input.headers, input.captchaToken),
    });

    return ok({ sent: true });
  } catch (error) {
    const code = extractBetterAuthErrorCode(error);
    if (code) return err(code);
    return err(
      error instanceof Error
        ? error.message
        : "Failed to request password reset."
    );
  }
}

/**
 * Resets a user's password using a valid email token.
 */
export async function resetPasswordWithToken(
  input: ResetPasswordInput
): Promise<Result<{ success: boolean }>> {
  const clientIp = extractClientIp(input.headers) ?? "unknown";
  const limit = await rateLimitPasswordReset(
    clientIp,
    input.token.slice(0, 16) || "token"
  );
  if (!limit.allowed) {
    return err("RATE_LIMITED");
  }

  try {
    await auth.api.resetPassword({
      body: {
        token: input.token,
        newPassword: input.newPassword,
      },
      headers: input.headers,
    });

    return ok({ success: true });
  } catch (error) {
    const code = extractBetterAuthErrorCode(error);
    if (code) return err(code);
    return err("INVALID_TOKEN");
  }
}

/**
 * Resolves the default post-authentication destination for a user, including
 * the first house slug for laundry-house staff.
 */
export async function resolvePostAuthRedirectForUser(
  userId: string,
  role: UserRole | string
): Promise<string> {
  if (role === "house") {
    const memberships = await getUserHouseMemberships(userId);
    if (memberships.length > 0) {
      return `/partner/${memberships[0].houseSlug}`;
    }
    return "/partner";
  }
  return getRoleDefaultRedirect(role);
}

/**
 * Completes a forced first-login password change, clears the mustChangePassword
 * flag, invalidates session caches, and returns the role-appropriate destination.
 */
export async function completeForcedPasswordChange(input: {
  userId: string;
  role: UserRole;
  currentPassword: string;
  newPassword: string;
  headers: Headers;
}): Promise<Result<{ redirectUrl: string }>> {
  const userRecord = await getUserById(input.userId);
  if (!userRecord || !userRecord.mustChangePassword) {
    return err("FORCED_CHANGE_NOT_REQUIRED");
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
        revokeOtherSessions: true,
      },
      headers: input.headers,
    });
  } catch {
    return err("INVALID_TEMPORARY_PASSWORD");
  }

  try {
    await clearUserMustChangePassword(input.userId);
    safeRevalidateAuthCache(input.userId);
  } catch {
    return err("FINALIZATION_FAILED");
  }

  const redirectUrl = await resolvePostAuthRedirectForUser(
    input.userId,
    input.role
  );
  return ok({ redirectUrl });
}

function isActiveAdmin(
  user: { role?: string | null; status?: string | null; banned?: boolean | null } | null | undefined
): boolean {
  return Boolean(user && user.role === "admin" && user.status !== "blocked" && !user.banned);
}

/**
 * Admin action: Resets a user's password directly (fallback when email is unavailable).
 */
export async function adminResetUserPassword(
  input: AdminResetPasswordInput
): Promise<Result<{ success: boolean }>> {
  const adminUser = await getUserById(input.adminUserId);
  if (!isActiveAdmin(adminUser)) {
    return err("Unauthorized: Only administrators can reset user passwords.");
  }

  const targetUser = await getUserById(input.targetUserId);
  if (!targetUser) {
    return err("Target user not found.");
  }

  try {
    if (input.headers) {
      await auth.api.setUserPassword({
        body: {
          userId: input.targetUserId,
          newPassword: input.newPassword,
        },
        headers: input.headers,
      });
      return ok({ success: true });
    }

    // Direct password update via Better Auth hasher and DAL
    const ctx = await (auth as unknown as { $context: Promise<{ password: { hash: (p: string) => Promise<string> } }> }).$context;
    const hashedPassword = await ctx.password.hash(input.newPassword);
    const updateRes = await setUserPasswordCredential({
      userId: input.targetUserId,
      hashedPassword,
    });

    if (!updateRes.ok) {
      return err(updateRes.error);
    }

    return ok({ success: true });
  } catch (error) {
    return err(
      error instanceof Error
        ? error.message
        : "Failed to reset password for user."
    );
  }
}

/**
 * Admin action: Creates a guest user with placeholder email and contact phone.
 * Guest users have no password and cannot sign in directly.
 */
export async function adminCreateGuestUser(
  input: AdminCreateGuestInput
): Promise<Result<{ id: string; email: string; name: string; contactPhone: string | null }>> {
  const adminUser = await getUserById(input.adminUserId);
  if (!isActiveAdmin(adminUser)) {
    return err("Unauthorized: Only administrators can create guest users.");
  }

  const created = await createGuestUser({
    name: input.name,
    phone: input.phone,
  });

  if (!created.ok) {
    return err(created.error);
  }

  return ok({
    id: created.value.id,
    email: created.value.email,
    name: created.value.name,
    contactPhone: created.value.contactPhone,
  });
}

/**
 * Admin action: Merges a guest customer account into a registered authenticated account.
 */
export async function adminMergeGuestUser(
  input: AdminMergeGuestInput
): Promise<Result<GuestMergeResult>> {
  const adminUser = await getUserById(input.adminUserId);
  if (!isActiveAdmin(adminUser)) {
    return err("Unauthorized: Only administrators can merge guest users.");
  }

  return mergeGuestUser({
    guestUserId: input.guestUserId,
    targetUserId: input.targetUserId,
  });
}

/**
 * Admin action: Blocks a user account, setting status to blocked and revoking active sessions.
 */
export async function adminBlockUser({
  adminUserId,
  targetUserId,
  reason,
}: {
  adminUserId: string;
  targetUserId: string;
  reason?: string;
}): Promise<Result<Record<string, unknown>>> {
  const adminUser = await getUserById(adminUserId);
  if (!isActiveAdmin(adminUser)) {
    return err("Unauthorized: Only administrators can block users.");
  }

  const result = await blockUserAccount({
    userId: targetUserId,
    reason,
  });

  if (!result.ok) {
    return err(result.error);
  }

  safeRevalidateAuthCache(targetUserId);
  return ok(result.value as unknown as Record<string, unknown>);
}

/**
 * Admin action: Unblocks a previously blocked user account.
 */
export async function adminUnblockUser({
  adminUserId,
  targetUserId,
}: {
  adminUserId: string;
  targetUserId: string;
}): Promise<Result<Record<string, unknown>>> {
  const adminUser = await getUserById(adminUserId);
  if (!isActiveAdmin(adminUser)) {
    return err("Unauthorized: Only administrators can unblock users.");
  }

  const result = await unblockUserAccount(targetUserId);

  if (!result.ok) {
    return err(result.error);
  }

  safeRevalidateAuthCache(targetUserId);
  return ok(result.value as unknown as Record<string, unknown>);
}

/**
 * Admin action: Sets the system role for a user account.
 */
export async function adminSetUserRole({
  adminUserId,
  targetUserId,
  role,
}: {
  adminUserId: string;
  targetUserId: string;
  role: UserRole;
}): Promise<Result<Record<string, unknown>>> {
  const adminUser = await getUserById(adminUserId);
  if (!isActiveAdmin(adminUser)) {
    return err("Unauthorized: Only administrators can change user roles.");
  }

  const result = await updateUserRole({
    userId: targetUserId,
    role,
  });

  if (!result.ok) {
    return err(result.error);
  }

  safeRevalidateAuthCache(targetUserId);
  return ok(result.value as unknown as Record<string, unknown>);
}

