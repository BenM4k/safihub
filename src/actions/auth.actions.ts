"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  requireRole,
  getRoleDefaultRedirect,
  getCurrentUser,
} from "@/services/auth/guards";
import {
  adminCreateGuestUser,
  adminMergeGuestUser,
  adminResetUserPassword,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  requestPasswordReset,
  resetPasswordWithToken,
  resolvePostAuthRedirectForUser,
} from "@/services/auth/auth.service";
import { resolveAuthErrorKey } from "@/lib/errors/auth-errors";
import { toSafeRelativePath } from "@/lib/safe-redirect";

import {
  getLoginSchema,
  getRegisterSchema,
  getForgotPasswordSchema,
  getResetPasswordSchema,
  getAdminCreateGuestSchema,
  getAdminMergeGuestSchema,
  getAdminResetPasswordSchema,
  type AuthActionState,
} from "@/lib/validations/auth.schema";

// --- Actions ---

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const t = await getTranslations("auth");
  const schema = getLoginSchema((k) => t(k as Parameters<typeof t>[0]));
  const parsed = schema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0]?.toString() || "form";
      errors[field] = issue.message;
    }
    return { success: false, errors };
  }

  const reqHeaders = await headers();
  const captchaToken =
    typeof formData.get("captchaToken") === "string"
      ? (formData.get("captchaToken") as string)
      : undefined;
  const res = await loginCustomer({
    email: parsed.data.email,
    password: parsed.data.password,
    headers: reqHeaders,
    captchaToken,
  });

  if (!res.ok) {
    const errorKey = resolveAuthErrorKey(res.error, "invalidCredentials");
    return {
      success: false,
      errors: { form: t(`validation.${errorKey}` as Parameters<typeof t>[0]) },
    };
  }

  if (res.value.mustChangePassword) {
    redirect("/change-password");
  }

  const rawCallback =
    (formData.get("callbackUrl") as string | null) ||
    (formData.get("next") as string | null);
  const defaultDest = getRoleDefaultRedirect(res.value.role);
  const safeDest = rawCallback
    ? toSafeRelativePath(rawCallback, defaultDest)
    : defaultDest;

  redirect(safeDest);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const t = await getTranslations("auth");
  const schema = getRegisterSchema((k) => t(k as Parameters<typeof t>[0]));
  const consentRaw = formData.get("consent");
  const consent = consentRaw === "on" || consentRaw === "true";
  const photoConsentRaw = formData.get("photoConsent");
  const photoConsent = photoConsentRaw === "on" || photoConsentRaw === "true";
  const parsed = schema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    consent,
    photoConsent,
  });

  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0]?.toString() || "form";
      errors[field] = issue.message;
    }
    return { success: false, errors };
  }

  const reqHeaders = await headers();
  const captchaToken =
    typeof formData.get("captchaToken") === "string"
      ? (formData.get("captchaToken") as string)
      : undefined;
  const fullName = `${parsed.data.firstName} ${parsed.data.lastName}`.trim();
  const res = await registerCustomer({
    name: fullName,
    email: parsed.data.email,
    password: parsed.data.password,
    phone: parsed.data.phone,
    consent: parsed.data.consent,
    photoConsent: parsed.data.photoConsent ?? photoConsent,
    headers: reqHeaders,
    captchaToken,
  });

  if (!res.ok) {
    const errorKey = resolveAuthErrorKey(res.error, "registrationFailed");
    const safeKey =
      errorKey === "rateLimited" ||
      errorKey === "phoneBlocked" ||
      errorKey === "captchaFailed"
        ? errorKey
        : "registrationFailed";
    return {
      success: false,
      errors: { form: t(`validation.${safeKey}` as Parameters<typeof t>[0]) },
    };
  }

  redirect("/login?registered=true&unverified=true");
}

export async function logoutAction(): Promise<void> {
  const reqHeaders = await headers();
  await logoutCustomer(reqHeaders);
  redirect("/login");
}

/**
 * Resolves the safe post-authentication redirect URL after client-side passkey sign-in,
 * honoring `mustChangePassword`, explicit safe `callbackUrl`, and role dashboards.
 */
export async function getPostPasskeyRedirectAction(
  rawCallbackUrl?: string | null
): Promise<string> {
  const user = await getCurrentUser({ fresh: true });
  if (!user || user.isGuest) {
    return "/login";
  }

  if (user.mustChangePassword) {
    return "/change-password";
  }

  const defaultDest = await resolvePostAuthRedirectForUser(user.id, user.role);
  return rawCallbackUrl
    ? toSafeRelativePath(rawCallbackUrl, defaultDest)
    : defaultDest;
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const t = await getTranslations("auth");
  const schema = getForgotPasswordSchema((k) => t(k as Parameters<typeof t>[0]));
  const parsed = schema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      success: false,
      errors: { email: parsed.error.issues[0]?.message || t("validation.invalidEmail") },
    };
  }

  const reqHeaders = await headers();
  const captchaToken =
    typeof formData.get("captchaToken") === "string"
      ? (formData.get("captchaToken") as string)
      : undefined;
  const res = await requestPasswordReset({
    email: parsed.data.email,
    redirectTo: "/reset-password",
    headers: reqHeaders,
    captchaToken,
  });

  if (!res.ok) {
    const errorKey = resolveAuthErrorKey(res.error, "resetRequestFailed");
    return {
      success: false,
      errors: {
        form:
          errorKey === "rateLimited"
            ? t("validation.rateLimited")
            : errorKey === "captchaFailed"
              ? t("validation.captchaFailed")
              : t("validation.resetRequestFailed"),
      },
    };
  }

  return {
    success: true,
    message: t("resetLinkSent"),
  };
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const t = await getTranslations("auth");
  const schema = getResetPasswordSchema((k) => t(k as Parameters<typeof t>[0]));
  const parsed = schema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0]?.toString() || "form";
      errors[field] = issue.message;
    }
    return { success: false, errors };
  }

  const reqHeaders = await headers();
  const res = await resetPasswordWithToken({
    token: parsed.data.token,
    newPassword: parsed.data.password,
    headers: reqHeaders,
  });

  if (!res.ok) {
    const errorKey = resolveAuthErrorKey(
      res.error,
      "invalidVerificationToken"
    );
    const errorMessage =
      errorKey === "invalidVerificationToken"
        ? t("invalidToken")
        : t(`validation.${errorKey}` as Parameters<typeof t>[0]);
    return {
      success: false,
      errors: { form: errorMessage },
    };
  }

  redirect("/login?reset=true");
}

export async function adminCreateGuestAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const t = await getTranslations("auth");
  const authRes = await requireRole(["admin"]);

  if (!authRes.ok) {
    return { success: false, errors: { form: t("adminRequired") } };
  }

  const schema = getAdminCreateGuestSchema((k) => t(k as Parameters<typeof t>[0]));
  const parsed = schema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    return { success: false, errors: { form: parsed.error.issues[0]?.message || t("validation.invalidInput") } };
  }

  const res = await adminCreateGuestUser({
    adminUserId: authRes.value.user.id,
    name: parsed.data.name,
    phone: parsed.data.phone,
  });

  if (!res.ok) {
    return { success: false, errors: { form: res.error } };
  }

  return { success: true, data: res.value };
}

export async function adminMergeGuestAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const t = await getTranslations("auth");
  const authRes = await requireRole(["admin"]);

  if (!authRes.ok) {
    return { success: false, errors: { form: t("adminRequired") } };
  }

  const schema = getAdminMergeGuestSchema((k) => t(k as Parameters<typeof t>[0]));
  const parsed = schema.safeParse({
    guestUserId: formData.get("guestUserId"),
    targetUserId: formData.get("targetUserId"),
  });

  if (!parsed.success) {
    return { success: false, errors: { form: parsed.error.issues[0]?.message || t("validation.invalidInput") } };
  }

  const res = await adminMergeGuestUser({
    adminUserId: authRes.value.user.id,
    guestUserId: parsed.data.guestUserId,
    targetUserId: parsed.data.targetUserId,
  });

  if (!res.ok) {
    return { success: false, errors: { form: res.error } };
  }

  return { success: true, data: res.value };
}

export async function adminResetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const t = await getTranslations("auth");
  const authRes = await requireRole(["admin"]);

  if (!authRes.ok) {
    return { success: false, errors: { form: t("adminRequired") } };
  }

  const reqHeaders = await headers();
  const schema = getAdminResetPasswordSchema((k) => t(k as Parameters<typeof t>[0]));
  const parsed = schema.safeParse({
    targetUserId: formData.get("targetUserId"),
    newPassword: formData.get("newPassword"),
  });

  if (!parsed.success) {
    return { success: false, errors: { form: parsed.error.issues[0]?.message || t("validation.invalidInput") } };
  }

  const res = await adminResetUserPassword({
    adminUserId: authRes.value.user.id,
    targetUserId: parsed.data.targetUserId,
    newPassword: parsed.data.newPassword,
    headers: reqHeaders,
  });

  if (!res.ok) {
    return { success: false, errors: { form: res.error } };
  }

  return { success: true, message: t("passwordUpdated") };
}
