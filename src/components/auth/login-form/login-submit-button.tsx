"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface LoginSubmitButtonProps {
  isPending?: boolean;
}

export function LoginSubmitButton({ isPending = false }: LoginSubmitButtonProps) {
  const t = useTranslations("auth");

  return (
    <Button
      type="submit"
      variant="primary"
      size="pill"
      disabled={isPending}
      className="w-full min-h-11 text-base font-semibold shadow-xs press"
    >
      {isPending ? (
        <>
          <Spinner className="mr-2" data-icon="inline-start" />
          {t("signingIn")}
        </>
      ) : (
        t("continueWithEmail")
      )}
    </Button>
  );
}
