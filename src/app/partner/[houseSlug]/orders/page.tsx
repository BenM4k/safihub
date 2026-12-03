import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { guardHouseRoute } from "@/services/auth";
import { PartnerOrdersHeader } from "@/components/house/orders/partner-orders-header";
import { PartnerOrdersInteractive } from "@/components/house/orders/partner-orders-interactive";
import { PartnerOrdersTabsSection } from "@/components/house/orders/partner-orders-tabs-section";
import { PartnerOrdersFilterBarWrapper } from "@/components/house/orders/partner-orders-filter-bar-wrapper";
import { PartnerOrdersListSection } from "@/components/house/orders/partner-orders-list-section";
import {
  PartnerOrdersPageSkeleton,
  PartnerOrdersSkeleton,
  PartnerOrdersTabsSkeleton,
} from "@/components/house/orders/partner-orders-skeleton";

interface PageProps {
  params: Promise<{ houseSlug: string }>;
  searchParams: Promise<{
    tab?: string;
    search?: string;
    date?: string;
    sort?: string;
    page?: string;
    pageSize?: string;
  }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { houseSlug } = await params;
  const t = await getTranslations("house.orders");
  return {
    title: t("metaTitle", { houseSlug }),
    description: t("metaDescription"),
  };
}

async function PartnerOrdersPageContent({
  params,
  searchParams,
}: PageProps) {
  const { houseSlug } = await params;

  const authCtx = await guardHouseRoute({ houseSlug });
  const houseId = authCtx.houseId;

  if (!houseId) {
    notFound();
  }

  return (
    <PartnerOrdersInteractive houseSlug={houseSlug}>
      {/* Stage Tabs with live count badges */}
      <Suspense fallback={<PartnerOrdersTabsSkeleton />}>
        <PartnerOrdersTabsSection
          houseId={houseId}
          searchParams={searchParams}
        />
      </Suspense>

      {/* Filter Bar with URL filters and Search button */}
      <PartnerOrdersFilterBarWrapper />

      {/* Orders List / Table & Pagination */}
      <Suspense fallback={<PartnerOrdersSkeleton />}>
        <PartnerOrdersListSection
          houseId={houseId}
          searchParams={searchParams}
        />
      </Suspense>
    </PartnerOrdersInteractive>
  );
}

export default function PartnerOrdersPage({
  params,
  searchParams,
}: PageProps) {
  return (
    <div className="space-y-6 sm:space-y-8 font-sans">
      <PartnerOrdersHeader />
      <Suspense fallback={<PartnerOrdersPageSkeleton hideHeader />}>
        <PartnerOrdersPageContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
