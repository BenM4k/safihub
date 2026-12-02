"use client";

import { useTranslations } from "next-intl";
import { CustomerErrorView } from "@/components/customer/customer-error-view";

interface FaqErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function FaqError({ error, reset }: FaqErrorProps) {
  const t = useTranslations("errors");

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="h-20 border-b border-border bg-card" />
      <main className="flex-1 flex flex-col justify-center py-12 px-4">
        <CustomerErrorView
          error={error}
          reset={reset}
          title={t("generic")}
          description={t("criticalErrorDesc")}
          showHousesLink={true}
        />
      </main>
    </div>
  );
}
