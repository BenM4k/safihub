"use server";

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { getCurrentUser } from "@/services/auth/guards";
import { completeForcedPasswordChange } from "@/services/auth/auth.service";
import { rateLimitPasswordChange } from "@/services/abuse";
import { err, ok, type Result } from "@/lib/result";
import { getChangePasswordSchema } from "@/lib/validations/auth.schema";

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Mot de passe temporaire requis"),
    newPassword: z
      .string()
      .min(8, "Le mot de passe doit contenir au moins 8 caractères")
      .regex(/[A-Z]/, "Le mot de passe doit contenir au moins une majuscule")
      .regex(/[a-z]/, "Le mot de passe doit contenir au moins une minuscule")
      .regex(/[0-9]/, "Le mot de passe doit contenir au moins un chiffre")
      .regex(
        /[^A-Za-z0-9]/,
        "Le mot de passe doit contenir au moins un caractère spécial"
      ),
    confirmPassword: z.string().min(1, "Veuillez confirmer votre mot de passe"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Les deux mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message:
      "Le nouveau mot de passe doit être différent du mot de passe temporaire",
    path: ["newPassword"],
  });

export async function changeForcedPasswordAction(
  formData: FormData
): Promise<Result<{ redirectUrl: string }>> {
  const t = await getTranslations("auth");
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return err(t("changePassword.errors.sessionExpired"));
  }

  if (!user.mustChangePassword) {
    return err(t("changePassword.errors.notRequired"));
  }

  const limit = await rateLimitPasswordChange(user.id);
  if (!limit.allowed) {
    return err(t("validation.rateLimited"));
  }

  const schema = getChangePasswordSchema((k) => t(k as Parameters<typeof t>[0]));
  const parsed = schema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return err(parsed.error.issues[0]?.message ?? t("validation.invalidInput"));
  }

  const reqHeaders = await headers();
  const result = await completeForcedPasswordChange({
    userId: user.id,
    role: user.role,
    currentPassword: parsed.data.currentPassword,
    newPassword: parsed.data.newPassword,
    headers: reqHeaders,
  });

  if (!result.ok) {
    if (result.error === "FORCED_CHANGE_NOT_REQUIRED") {
      return err(t("changePassword.errors.notRequired"));
    }
    if (result.error === "INVALID_TEMPORARY_PASSWORD") {
      return err(t("changePassword.errors.invalidTempPassword"));
    }
    return err(t("changePassword.errors.finalizationFailed"));
  }

  return ok(result.value);
}
