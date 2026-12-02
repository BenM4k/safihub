"use client";

import { useState, useTransition, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AlertCircle } from "lucide-react";
import { LoginHeader } from "./login-header";
import { LoginBanner } from "./login-banner";
import { LoginSubmitButton } from "./login-submit-button";
import { LoginSwitch } from "./login-switch";
import { PasswordInput } from "../password-input";
import { PasskeyLoginButton } from "../passkey-login-button";
import { TurnstileWidget } from "../turnstile-widget";
import { loginAction } from "@/actions/auth.actions";
import {
  getLoginSchema,
  initialAuthState,
  type LoginFormValues,
} from "@/lib/validations/auth.schema";

function LoginFormInner() {
  const t = useTranslations("auth");
  const searchParams = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [isPending, startTransition] = useTransition();

  const callbackUrl =
    searchParams.get("callbackUrl") || searchParams.get("next") || "";

  const schema = getLoginSchema((k) => t(k as Parameters<typeof t>[0]));

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onSubmit",
  });

  const onSubmit = (data: LoginFormValues) => {
    setServerError(null);
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("email", data.email);
        formData.append("password", data.password);
        if (callbackUrl) {
          formData.append("callbackUrl", callbackUrl);
        }
        if (captchaToken) {
          formData.append("captchaToken", captchaToken);
        }

        const res = await loginAction(initialAuthState, formData);
        if (!res.success && res.errors) {
          setCaptchaResetKey((k) => k + 1);
          if (res.errors.form) {
            setServerError(res.errors.form);
          }
          if (res.errors.email) {
            setError("email", { message: res.errors.email });
          }
          if (res.errors.password) {
            setError("password", { message: res.errors.password });
          }
        }
      } catch (err) {
        // Re-throw Next.js redirect errors cleanly
        if (
          err &&
          typeof err === "object" &&
          "digest" in err &&
          typeof (err as { digest?: unknown }).digest === "string" &&
          (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
        ) {
          throw err;
        }
        setCaptchaToken("");
        setCaptchaResetKey((k) => k + 1);
        setServerError(t("validation.networkError"));
      }
    });
  };

  return (
    <div className="w-full max-w-sm sm:max-w-md mx-auto animate-enter">
      <LoginHeader />

      <LoginBanner />

      {serverError && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel
            htmlFor="login-email"
            className="text-xs sm:text-sm font-semibold"
          >
            {t("emailLabel")} <span className="text-destructive">*</span>
          </FieldLabel>
          <Input
            id="login-email"
            type="email"
            autoComplete="username webauthn"
            placeholder={t("emailPlaceholder")}
            className="text-base sm:text-sm"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            {...register("email")}
          />
          {errors.email?.message && (
            <FieldError id="email-error">{errors.email.message}</FieldError>
          )}
        </Field>

        <Field data-invalid={Boolean(errors.password)}>
          <div className="flex items-center justify-between">
            <FieldLabel
              htmlFor="login-password"
              className="text-xs sm:text-sm font-semibold"
            >
              {t("passwordLabel")} <span className="text-destructive">*</span>
            </FieldLabel>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary hover:underline underline-offset-4"
            >
              {t("forgotPasswordLink")}
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password webauthn"
            placeholder={t("passwordPlaceholder")}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            {...register("password")}
          />
          {errors.password?.message && (
            <FieldError id="password-error">
              {errors.password.message}
            </FieldError>
          )}
        </Field>

        <TurnstileWidget
          action="login"
          onToken={setCaptchaToken}
          resetKey={captchaResetKey}
        />

        <div className="pt-2">
          <LoginSubmitButton isPending={isPending} />
        </div>
      </form>

      <PasskeyLoginButton onError={setServerError} disabled={isPending} />

      <LoginSwitch />
    </div>
  );
}

export function LoginForm() {
  return (
    <Suspense fallback={<div className="w-full max-w-sm sm:max-w-md mx-auto h-96 rounded-2xl bg-muted animate-shimmer" />}>
      <LoginFormInner />
    </Suspense>
  );
}
