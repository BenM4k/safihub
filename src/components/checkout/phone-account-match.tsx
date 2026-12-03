"use client";

import { UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import type { PhoneAccountMatchState } from "./use-phone-account-lookup";

interface PhoneAccountMatchProps {
  match?: PhoneAccountMatchState;
}

/**
 * Displays a polite status notice when a guest's phone number matches an existing account.
 */
export function PhoneAccountMatch({ match }: PhoneAccountMatchProps) {
  const t = useTranslations("checkout");

  if (!match || match.status === "idle" || match.status === "none") {
    return <div aria-live="polite" />;
  }

  return (
    <div aria-live="polite">
      {match.status === "checking" && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground pt-1">
          <Spinner className="size-3.5" aria-hidden="true" />
          <span>{t("phoneAccountChecking")}</span>
        </p>
      )}

      {match.status === "matched" && (
        <Alert variant="success" role="status" className="mt-1.5 py-2.5 px-3 text-xs">
          <UserCheck className="size-4" aria-hidden="true" />
          <AlertDescription className="text-xs">
            {match.firstName
              ? t("phoneAccountMatched", { name: match.firstName })
              : t("phoneAccountMatchedNoName")}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
