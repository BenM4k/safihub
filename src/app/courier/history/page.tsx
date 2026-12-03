import { Suspense } from "react";
import { guardCourierRoute } from "@/services/auth";
import { getCourierHistoryService } from "@/services/courier";
import { HistoryListView } from "@/components/courier/history-list-view";
import { CourierHistorySkeleton } from "@/components/courier/courier-history-skeleton";

async function CourierHistoryContent() {
  const auth = await guardCourierRoute();

  const historyRes = await getCourierHistoryService(auth.user.id);
  if (!historyRes.ok) {
    throw new Error(historyRes.error);
  }

  return <HistoryListView data={historyRes.value} />;
}

export default function CourierHistoryPage() {
  return (
    <Suspense fallback={<CourierHistorySkeleton />}>
      <CourierHistoryContent />
    </Suspense>
  );
}
