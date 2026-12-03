import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { guardHouseRoute } from "@/services/auth";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestItemModal } from "@/components/house/catalogue/request-item-modal";
import { PartnerCatalogueHeader } from "@/components/house/catalogue/partner-catalogue-header";
import {
  HouseCatalogueSection,
  HouseItemRequestsSection,
} from "@/components/house/catalogue/catalogue-sections";
import {
  PartnerCatalogueSkeleton,
  CatalogueGridSkeleton,
  ItemRequestsSkeleton,
} from "@/components/house/catalogue/partner-catalogue-skeleton";

interface PageProps {
  params: Promise<{ houseSlug: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { houseSlug } = await params;
  const t = await getTranslations("house.catalogue");
  return {
    title: t("metaTitle", { houseSlug }),
    description: t("metaDescription"),
  };
}

async function PartnerCatalogueAction({ params }: PageProps) {
  const { houseSlug } = await params;
  const authCtx = await guardHouseRoute({ houseSlug });
  const houseId = authCtx.houseId;

  if (!houseId) {
    notFound();
  }

  return <RequestItemModal houseId={houseId} />;
}

async function PartnerCatalogueContent({ params }: PageProps) {
  const { houseSlug } = await params;
  const authCtx = await guardHouseRoute({ houseSlug });
  const houseId = authCtx.houseId;

  if (!houseId) {
    notFound();
  }

  return (
    <>
      {/* Catalogue Grid View */}
      <Suspense fallback={<CatalogueGridSkeleton />}>
        <HouseCatalogueSection houseId={houseId} houseSlug={houseSlug} />
      </Suspense>

      {/* Previously requested items */}
      <Suspense fallback={<ItemRequestsSkeleton />}>
        <HouseItemRequestsSection houseId={houseId} />
      </Suspense>
    </>
  );
}

export default function PartnerCataloguePage({ params }: PageProps) {
  return (
    <div className="space-y-6 sm:space-y-8 pb-24 sm:pb-28 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <PartnerCatalogueHeader />

        {/* Secondary Action: Demander un nouvel article */}
        <div className="shrink-0">
          <Suspense
            fallback={
              <Skeleton className="h-9 w-44 rounded-lg shrink-0 self-start sm:self-auto" />
            }
          >
            <PartnerCatalogueAction params={params} />
          </Suspense>
        </div>
      </div>

      <Suspense fallback={<PartnerCatalogueSkeleton hideHeader />}>
        <PartnerCatalogueContent params={params} />
      </Suspense>
    </div>
  );
}
