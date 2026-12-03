import { Skeleton } from "@/components/ui/skeleton";
import { PartnerCatalogueHeader } from "@/components/house/catalogue/partner-catalogue-header";
import { PartnerCatalogueSkeleton } from "@/components/house/catalogue/partner-catalogue-skeleton";

export default function PartnerCatalogueLoading() {
  return (
    <div className="space-y-6 sm:space-y-8 pb-24 sm:pb-28 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <PartnerCatalogueHeader />
        <Skeleton className="h-9 w-44 rounded-lg shrink-0 self-start sm:self-auto" />
      </div>
      <PartnerCatalogueSkeleton hideHeader />
    </div>
  );
}
