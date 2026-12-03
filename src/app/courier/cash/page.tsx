import { Suspense } from "react";
import { guardCourierRoute } from "@/services/auth";
import { getCourierCashService } from "@/services/courier";
import { CashOverviewCard } from "@/components/courier/cash-overview-card";
import { CourierCashSkeleton } from "@/components/courier/courier-cash-skeleton";

async function CourierCashContent() {
  const auth = await guardCourierRoute();

  const cashRes = await getCourierCashService(auth.user.id);
  if (!cashRes.ok) {
    throw new Error(cashRes.error);
  }

  return <CashOverviewCard data={cashRes.value} />;
}

export default function CourierCashPage() {
  return (
    <Suspense fallback={<CourierCashSkeleton />}>
      <CourierCashContent />
    </Suspense>
  );
}
