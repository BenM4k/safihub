import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { getCachedCustomerHousesData } from "@/lib/cached-data";
import { HousesSplitView } from "@/components/houses/houses-split-view";
import { HousesSearchSkeleton } from "@/components/houses/houses-search-skeleton";
import { parseHousesSearchParams } from "@/lib/houses-query";
import { constructMetadata } from "@/lib/seo";
import { createBreadcrumbJsonLd } from "@/lib/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("customerHouses.meta");
  return constructMetadata({
    title: t("listTitle"),
    description: t("listDesc"),
    path: "/houses",
  });
}

type SearchParamsInput = Promise<Record<string, string | string[] | undefined>>;

async function HousesBreadcrumbsJsonLd() {
  const tNav = await getTranslations("nav");
  const breadcrumbsJsonLd = createBreadcrumbJsonLd([
    { name: tNav("home"), path: "/" },
    { name: tNav("houses"), path: "/houses" },
  ]);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsJsonLd) }}
    />
  );
}

async function HousesResultsContent({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  const resolvedParams = await searchParams;
  const filter = parseHousesSearchParams(resolvedParams);
  const pageData = await getCachedCustomerHousesData(filter);

  return (
    <HousesSplitView
      initialData={pageData}
      initialFilter={filter}
      initialNeighborhoodId={filter.neighborhoodId}
    />
  );
}

export default function CustomerHousesPage({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Suspense fallback={null}>
        <HousesBreadcrumbsJsonLd />
      </Suspense>
      <SessionNavbar variant="solid" />
      <main className="flex-1 overflow-hidden">
        <Suspense fallback={<HousesSearchSkeleton />}>
          <HousesResultsContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
