"use client";

import { useTranslations } from "next-intl";
import { CustomerErrorView } from "@/components/customer/customer-error-view";

interface OrderDisputeErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function OrderDisputeError({
  error,
  reset,
}: OrderDisputeErrorProps) {
  const t = useTranslations("errors");

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="h-18 border-b border-border bg-card" />
      <main className="flex-1 flex flex-col justify-center py-12 px-4">
        <CustomerErrorView
          error={error}
          reset={reset}
          title={t("orderDetailTitle")}
          description={t("orderDetailDesc")}
          showHousesLink={false}
        />
      </main>
    </div>
  );
}
