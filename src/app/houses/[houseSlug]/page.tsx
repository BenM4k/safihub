import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { getCurrentUser } from "@/services/auth";
import { getHouseViewerContext } from "@/services/house/customer-search.service";
import {
  getCachedCustomerHousesBaseData,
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
import {
  PressingWriteReviewButton,
  PressingWriteReviewFallback,
} from "@/components/houses/detail/pressing-write-review-button";
import { getAppBaseUrl } from "@/lib/app-url";
import type { CustomerHouseDetailData, NeighborhoodRecord } from "@/dal";
import type { HouseReviewItem, HouseReviewStatsData } from "@/dal/review.dal";

interface HouseDetailPageProps {
  params: Promise<{ houseSlug: string }>;
}

export async function generateStaticParams(): Promise<
  Array<{ houseSlug: string }>
> {
  try {
    const baseData = await getCachedCustomerHousesBaseData();
    const slugs = baseData.houses
      .map((house) => house.slug)
      .filter((slug) => Boolean(slug));
    if (slugs.length > 0) {
      return slugs.map((houseSlug) => ({ houseSlug }));
    }
  } catch {
    // Fallback below keeps Cache Components build valid if DB is unreachable
  }
  return [{ houseSlug: "__placeholder__" }];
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

async function HouseReviewActionStream({
  houseId,
  houseName,
}: {
  houseId: string;
  houseName: string;
}) {
  const user = await getCurrentUser();
  const viewerContext = await getHouseViewerContext({
    houseId,
    userId: user?.id,
    userRole: user?.role,
    isApproved: true,
  });

  return (
    <PressingWriteReviewButton
      houseId={houseId}
      houseName={houseName}
      eligibleOrders={viewerContext.eligibleOrders}
      isAuthenticated={Boolean(user)}
    />
  );
}

async function UnapprovedHousePreview({
  data,
  initialReviews,
  stats,
  neighborhoods,
  zoneFees,
  usdExchangeRate,
  pageUrl,
}: {
  data: CustomerHouseDetailData;
  initialReviews: HouseReviewItem[];
  stats: HouseReviewStatsData;
  neighborhoods: NeighborhoodRecord[];
  zoneFees: Record<string, number>;
  usdExchangeRate: number | null;
  pageUrl: string;
}) {
  const [user, t] = await Promise.all([
    getCurrentUser(),
    getTranslations("customerHouses"),
  ]);
  const viewerContext = await getHouseViewerContext({
    houseId: data.house.id,
    userId: user?.id,
    userRole: user?.role,
    isApproved: false,
  });

  if (!viewerContext.canPreviewUnapproved) {
    notFound();
  }

  return (
    <>
      <PressingJsonLd house={data.house} url={pageUrl} />
      <div className="bg-warning/15 border-b border-warning/30 text-foreground py-2.5 px-4 text-center text-xs font-bold flex items-center justify-center gap-2">
        <span className="size-2 rounded-full bg-warning animate-pulse" />
        <span>{t("previewPendingBanner")}</span>
      </div>
      <HouseCatalogueView
        data={data}
        initialReviews={initialReviews}
        stats={stats}
        eligibleOrders={viewerContext.eligibleOrders}
        neighborhoods={neighborhoods}
        zoneFees={zoneFees}
        usdExchangeRate={usdExchangeRate}
        isAuthenticated={Boolean(user)}
      />
    </>
  );
}

async function HouseDetailContent({ params }: HouseDetailPageProps) {
  const { houseSlug } = await params;
  const profileRes = await getCachedCustomerHouseProfile(houseSlug);

  if (!profileRes.ok || !profileRes.value.house.isActive) {
    notFound();
  }

  const data = profileRes.value;
  const isApproved = data.house.reviewStatus
    ? data.house.reviewStatus === "approved"
    : true;

  const [reviewsData, stats, neighborhoods, zoneFeesRows, rateRecord] =
    await Promise.all([
      getCachedHouseReviews(data.house.id, 10),
      getCachedHouseRatingStats(data.house.id),
      getCachedNeighborhoods(),
      getCachedZoneFees(),
      getCachedExchangeRate("USD", "CDF"),
    ]);

  const zoneFeesMap: Record<string, number> = {};
  for (const fee of zoneFeesRows) {
    if (fee.houseZoneId === data.house.zoneId) {
      zoneFeesMap[fee.customerZoneId] = fee.deliveryFee;
    }
  }

  const usdExchangeRate = rateRecord?.rate ? Number(rateRecord.rate) : null;
  const baseUrl = getAppBaseUrl();
  const pageUrl = `${baseUrl}/houses/${data.house.slug}`;

  if (!isApproved) {
    return (
      <Suspense fallback={<HouseDetailSkeleton />}>
        <UnapprovedHousePreview
          data={data}
          initialReviews={reviewsData.reviews}
          stats={stats}
          neighborhoods={neighborhoods}
          zoneFees={zoneFeesMap}
          usdExchangeRate={usdExchangeRate}
          pageUrl={pageUrl}
        />
      </Suspense>
    );
  }

  return (
    <>
      <PressingJsonLd house={data.house} url={pageUrl} />
      <HouseCatalogueView
        data={data}
        initialReviews={reviewsData.reviews}
        stats={stats}
        neighborhoods={neighborhoods}
        zoneFees={zoneFeesMap}
        usdExchangeRate={usdExchangeRate}
        reviewActionSlot={
          <Suspense fallback={<PressingWriteReviewFallback />}>
            <HouseReviewActionStream
              houseId={data.house.id}
              houseName={data.house.name}
            />
          </Suspense>
        }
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
