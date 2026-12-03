import { PartnerOrdersHeader } from "@/components/house/orders/partner-orders-header";
import { PartnerOrdersPageSkeleton } from "@/components/house/orders/partner-orders-skeleton";

export default function PartnerOrdersLoading() {
  return (
    <div className="space-y-6 sm:space-y-8 font-sans">
      <PartnerOrdersHeader />
      <PartnerOrdersPageSkeleton hideHeader />
    </div>
  );
}
