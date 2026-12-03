import { PartnerHoursSkeleton } from "@/components/house/hours/partner-hours-skeleton";

export default function PartnerHoursLoading() {
  return (
    <div className="space-y-8 sm:space-y-10 pb-24 sm:pb-28 max-w-6xl font-sans">
      <PartnerHoursSkeleton />
    </div>
  );
}
