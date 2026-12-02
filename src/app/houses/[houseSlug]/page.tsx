import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { getCurrentUser } from "@/services/auth";
import { getHouseViewerContext } from "@/services/house/customer-search.service";
import {
  getCachedCustomerHouseProfile,
  getCachedHouseReviews,
  getCachedHouseRatingStats,
  getCachedNeighborhoods,
  getCachedZoneFees,
  getCachedExchangeRate,
} from "@/lib/cached-data";
import { HouseCatalogueView } from "@/components/houses/detail/house-catalogue-view";
import { HouseDetailSkeleton } from "@/components/houses/detail/house-detail-skeleton";
import { PressingJsonLd } from "@/components/houses/detail/pressing-json-ld";
import { getAppBaseUrl } from "@/lib/app-url";

interface HouseDetailPageProps {
  params: Promise<{ houseSlug: string }>;
}

export async function generateMetadata({
  params,
}: HouseDetailPageProps): Promise<Metadata> {
  const [{ houseSlug }, tMeta] = await Promise.all([
    params,
    getTranslations("customerHouses.meta"),
  ]);
  const res = await getCachedCustomerHouseProfile(houseSlug);
  const isApproved =
    res.ok && res.value?.house?.reviewStatus
      ? res.value.house.reviewStatus === "approved"
      : true;
  if (!res.ok || !res.value.house.isActive || !isApproved) {
    return {
      title: tMeta("notFoundTitle"),
      robots: { index: false, follow: false },
    };
  }

  const { house } = res.value;
  const baseUrl = getAppBaseUrl();
  const pageUrl = `${baseUrl}/houses/${house.slug}`;
  const cover =
    house.coverImageUrl ||
    house.imageUrl ||
    `${baseUrl}/houses/${house.slug}/opengraph-image`;
  const title = tMeta("detailTitle", { name: house.name });
  const description = tMeta("detailDesc", {
    name: house.name,
    neighborhood: house.neighborhoodName,
  });

  return {
    title,
    description,
    alternates: {
      canonical: pageUrl,
      languages: {
        "fr-CD": pageUrl,
        "sw-CD": pageUrl,
        "en-US": pageUrl,
      },
    },
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: "SafiHub",
      locale: "fr_CD",
      alternateLocale: ["sw_CD", "en_US"],
      type: "website",
      images: [
        {
          url: cover,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [cover],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
      },
    },
  };
}

async function HouseDetailContent({ params }: HouseDetailPageProps) {
  const [{ houseSlug }, t] = await Promise.all([
    params,
    getTranslations("customerHouses"),
  ]);

  const [user, profileRes] = await Promise.all([
    getCurrentUser(),
    getCachedCustomerHouseProfile(houseSlug),
  ]);

  if (!profileRes.ok || !profileRes.value.house.isActive) {
    notFound();
  }

  const data = profileRes.value;
  const isApproved = data.house.reviewStatus
    ? data.house.reviewStatus === "approved"
    : true;

  const [
    viewerContext,
    reviewsData,
    stats,
    neighborhoods,
    zoneFeesRows,
    rateRecord,
  ] = await Promise.all([
    getHouseViewerContext({
      houseId: data.house.id,
      userId: user?.id,
      userRole: user?.role,
      isApproved,
    }),
    getCachedHouseReviews(data.house.id, 10),
    getCachedHouseRatingStats(data.house.id),
    getCachedNeighborhoods(),
    getCachedZoneFees(),
    getCachedExchangeRate("USD", "CDF"),
  ]);

  if (!isApproved && !viewerContext.canPreviewUnapproved) {
    notFound();
  }

  const zoneFeesMap: Record<string, number> = {};
  for (const fee of zoneFeesRows) {
    if (fee.houseZoneId === data.house.zoneId) {
      zoneFeesMap[fee.customerZoneId] = fee.deliveryFee;
    }
  }

  const usdExchangeRate = rateRecord?.rate ? Number(rateRecord.rate) : null;
  const baseUrl = getAppBaseUrl();
  const pageUrl = `${baseUrl}/houses/${data.house.slug}`;

  return (
    <>
      <PressingJsonLd house={data.house} url={pageUrl} />
      {!isApproved && (
        <div className="bg-warning/15 border-b border-warning/30 text-foreground py-2.5 px-4 text-center text-xs font-bold flex items-center justify-center gap-2">
          <span className="size-2 rounded-full bg-warning animate-pulse" />
          <span>{t("previewPendingBanner")}</span>
        </div>
      )}
      <HouseCatalogueView
        data={data}
        initialReviews={reviewsData.reviews}
        stats={stats}
        eligibleOrders={viewerContext.eligibleOrders}
        neighborhoods={neighborhoods}
        zoneFees={zoneFeesMap}
        usdExchangeRate={usdExchangeRate}
        isAuthenticated={Boolean(user)}
      />
    </>
  );
}

export default function CustomerHouseDetailPage({
  params,
}: HouseDetailPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1">
        <Suspense fallback={<HouseDetailSkeleton />}>
          <HouseDetailContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
