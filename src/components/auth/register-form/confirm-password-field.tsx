"use client";

import { useTranslations } from "next-intl";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { PasswordInput } from "../password-input";

interface ConfirmPasswordFieldProps {
  error?: string;
  registration: UseFormRegisterReturn;
}

export function ConfirmPasswordField({
  error,
  registration,
}: ConfirmPasswordFieldProps) {
  const t = useTranslations("auth");

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel
        htmlFor="confirmPassword"
        className="text-xs sm:text-sm font-semibold"
      >
        {t("confirmPasswordLabel")} <span className="text-destructive">*</span>
      </FieldLabel>

      <PasswordInput
        id="confirmPassword"
        placeholder={t("confirmPasswordPlaceholder")}
        autoComplete="new-password"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "confirm-error" : undefined}
        {...registration}
      />

      {error && <FieldError id="confirm-error">{error}</FieldError>}
    </Field>
  );
}
