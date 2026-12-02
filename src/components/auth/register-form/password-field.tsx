"use client";

import { useTranslations } from "next-intl";
import {
  useWatch,
  type Control,
  type UseFormRegisterReturn,
} from "react-hook-form";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { PasswordInput } from "../password-input";
import {
  PasswordCriteria,
  evaluateFiveRulePassword,
} from "./password-criteria";
import type { RegisterFormValues } from "@/lib/validations/auth.schema";

interface PasswordFieldProps {
  error?: string;
  control: Control<RegisterFormValues>;
  registration: UseFormRegisterReturn;
}

export function PasswordField({
  error,
  control,
  registration,
}: PasswordFieldProps) {
  const t = useTranslations("auth");
  const value = useWatch({ control, name: "password" }) || "";
  const checks = evaluateFiveRulePassword(value);

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor="password" className="text-xs sm:text-sm font-semibold">
        {t("passwordLabel")} <span className="text-destructive">*</span>
      </FieldLabel>

      <PasswordInput
        id="password"
        placeholder={t("passwordPlaceholder")}
        autoComplete="new-password"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "password-error" : undefined}
        {...registration}
      />

      {error && <FieldError id="password-error">{error}</FieldError>}

      <PasswordCriteria checks={checks} />
    </Field>
  );
}
