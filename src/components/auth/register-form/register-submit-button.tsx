"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface RegisterSubmitButtonProps {
  isDisabled?: boolean;
  isPending?: boolean;
}

export function RegisterSubmitButton({
  isDisabled = false,
  isPending = false,
}: RegisterSubmitButtonProps) {
  const t = useTranslations("auth");

  return (
    <Button
      type="submit"
      variant="primary"
      size="pill"
      disabled={isPending || isDisabled}
      className="w-full min-h-11 text-base font-semibold shadow-xs press disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
    >
      {isPending ? (
        <>
          <Spinner className="mr-2" data-icon="inline-start" />
          {t("registering")}
        </>
      ) : (
        t("signUp")
      )}
    </Button>
  );
}
