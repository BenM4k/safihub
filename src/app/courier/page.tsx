import { Suspense } from "react";
import { guardCourierRoute } from "@/services/auth";
import { getCourierAssignedMissionsService } from "@/services/courier";
import { MissionListView } from "@/components/courier/mission-list-view";
import { CourierMissionsSkeleton } from "@/components/courier/courier-missions-skeleton";

async function CourierMissionsContent() {
  const auth = await guardCourierRoute();

  const missionsRes = await getCourierAssignedMissionsService(auth.user.id);
  const initialMissions = missionsRes.ok ? missionsRes.value : [];

  return <MissionListView initialMissions={initialMissions} />;
}

export default function CourierPage() {
  return (
    <Suspense fallback={<CourierMissionsSkeleton />}>
      <CourierMissionsContent />
    </Suspense>
  );
}
