"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertCircle, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { PasswordInput } from "./password-input";
import {
  PasswordCriteria,
  evaluateFiveRulePassword,
  isFiveRulePasswordValid,
} from "./register-form/password-criteria";
import { changeForcedPasswordAction } from "@/actions/auth-password.actions";

export function ChangePasswordForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const checks = evaluateFiveRulePassword(newPassword);
  const isStrong = isFiveRulePasswordValid(checks);
  const passwordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword;
  const isFormValid =
    currentPassword.length > 0 &&
    isStrong &&
    passwordsMatch &&
    currentPassword !== newPassword;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isFormValid || isPending) return;

    setError(null);
    const fd = new FormData();
    fd.set("currentPassword", currentPassword);
    fd.set("newPassword", newPassword);
    fd.set("confirmPassword", confirmPassword);

    startTransition(async () => {
      try {
        const res = await changeForcedPasswordAction(fd);
        if (!res.ok) {
          setError(res.error);
        } else {
          router.push(res.value.redirectUrl);
          router.refresh();
        }
      } catch {
        setError(t("validation.networkError"));
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 animate-enter">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <AlertDescription className="text-xs font-semibold">
            {error}
          </AlertDescription>
        </Alert>
      )}

      <Field className="space-y-1.5">
        <FieldLabel
          htmlFor="current-password"
          className="text-xs sm:text-sm font-semibold text-foreground"
        >
          {t("changePassword.currentLabel")}
        </FieldLabel>
        <PasswordInput
          id="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder={t("changePassword.currentPlaceholder")}
          autoComplete="current-password"
          required
        />
      </Field>

      <Field className="space-y-1.5">
        <FieldLabel
          htmlFor="new-password"
          className="text-xs sm:text-sm font-semibold text-foreground"
        >
          {t("changePassword.newLabel")}
        </FieldLabel>
        <PasswordInput
          id="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder={t("changePassword.newPlaceholder")}
          autoComplete="new-password"
          required
        />
        <PasswordCriteria checks={checks} />
      </Field>

      <Field
        className="space-y-1.5"
        data-invalid={confirmPassword.length > 0 && !passwordsMatch}
      >
        <FieldLabel
          htmlFor="confirm-password"
          className="text-xs sm:text-sm font-semibold text-foreground"
        >
          {t("changePassword.confirmLabel")}
        </FieldLabel>
        <PasswordInput
          id="confirm-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder={t("changePassword.confirmPlaceholder")}
          autoComplete="new-password"
          required
        />
        {confirmPassword.length > 0 && !passwordsMatch && (
          <FieldError>{t("validation.passwordsMismatch")}</FieldError>
        )}
      </Field>

      <Button
        type="submit"
        variant="primary"
        size="pill"
        disabled={!isFormValid || isPending}
        className="w-full min-h-11 text-sm font-bold gap-2 mt-2 press"
      >
        {isPending ? (
          <Spinner
            className="size-4"
            aria-label={t("changePassword.submitting")}
          />
        ) : (
          <KeyRound className="size-4" aria-hidden="true" />
        )}
        <span>
          {isPending
            ? t("changePassword.submitting")
            : t("changePassword.submit")}
        </span>
      </Button>
    </form>
  );
}
