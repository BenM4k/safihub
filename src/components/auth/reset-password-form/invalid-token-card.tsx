"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function InvalidTokenCard() {
  const t = useTranslations("auth");

  return (
    <div className="space-y-4 animate-enter">
      <Alert
        variant="default"
        className="border-warning/30 bg-warning/10 text-foreground [&>svg]:text-warning"
      >
        <AlertCircle className="size-4" aria-hidden="true" />
        <AlertDescription>{t("invalidToken")}</AlertDescription>
      </Alert>
      <div className="text-center pt-2">
        <Link
          href="/forgot-password"
          className="text-sm font-medium text-primary hover:underline underline-offset-4"
        >
          {t("forgotPasswordLink")}
        </Link>
      </div>
    </div>
  );
}
