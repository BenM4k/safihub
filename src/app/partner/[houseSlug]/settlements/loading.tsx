import { PartnerSettlementsHeader } from "@/components/house/settlements/partner-settlements-header";
import { PartnerSettlementsSkeleton } from "@/components/house/settlements/partner-settlements-skeleton";

export default function PartnerSettlementsLoading() {
  return (
    <div className="space-y-6 sm:space-y-8 pb-24 sm:pb-28 font-sans">
      <PartnerSettlementsHeader />
      <PartnerSettlementsSkeleton hideHeader />
    </div>
  );
}
