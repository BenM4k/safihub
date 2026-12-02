"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, AlertCircle } from "lucide-react";

/**
 * Displays status banners on `/login` for post-registration, email verification,
 * password reset, invalid token, and blocked-account redirects.
 */
export function LoginBanner() {
  const searchParams = useSearchParams();
  const t = useTranslations("auth");

  const errorParam = searchParams.get("error");
  const isBlocked = errorParam === "blocked";
  const isRegistered = searchParams.get("registered") === "true";
  const isUnverified =
    searchParams.get("unverified") === "true" || errorParam === "unverified";
  const isVerified = searchParams.get("verified") === "true";
  const isReset = searchParams.get("reset") === "true";
  const isInvalidToken =
    errorParam === "invalid_token" ||
    errorParam === "TOKEN_EXPIRED" ||
    errorParam === "INVALID_TOKEN";

  if (isBlocked) {
    return (
      <Alert variant="destructive" className="mb-4">
        <AlertCircle className="size-4" aria-hidden="true" />
        <AlertDescription>{t("validation.accountBlocked")}</AlertDescription>
      </Alert>
    );
  }

  if (isInvalidToken) {
    return (
      <Alert variant="destructive" className="mb-4">
        <AlertCircle className="size-4" aria-hidden="true" />
        <AlertDescription>
          {t("validation.invalidVerificationToken")}
        </AlertDescription>
      </Alert>
    );
  }

  if (isUnverified) {
    return (
      <Alert
        variant="default"
        className="mb-4 border-warning/30 bg-warning/10 text-foreground [&>svg]:text-warning"
      >
        <AlertCircle className="size-4" aria-hidden="true" />
        <AlertDescription>
          {isRegistered
            ? t("registeredVerifyNotice")
            : t("emailNotVerifiedAlert")}
        </AlertDescription>
      </Alert>
    );
  }

  if (isVerified) {
    return (
      <Alert variant="success" className="mb-4">
        <CheckCircle2 className="size-4" aria-hidden="true" />
        <AlertDescription>{t("emailVerifiedSuccess")}</AlertDescription>
      </Alert>
    );
  }

  if (isReset) {
    return (
      <Alert variant="success" className="mb-4">
        <CheckCircle2 className="size-4" aria-hidden="true" />
        <AlertDescription>{t("resetSuccess")}</AlertDescription>
      </Alert>
    );
  }

  if (isRegistered) {
    return (
      <Alert variant="success" className="mb-4">
        <CheckCircle2 className="size-4" aria-hidden="true" />
        <AlertDescription>{t("registeredSuccess")}</AlertDescription>
      </Alert>
    );
  }

  return null;
}
