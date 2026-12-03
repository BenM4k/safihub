import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { guardHouseRoute } from "@/services/auth";
import { getPartnerSettlements } from "@/services/house";
import { SettlementsView } from "@/components/house/settlements/settlements-view";
import { PartnerSettlementsHeader } from "@/components/house/settlements/partner-settlements-header";
import { PartnerSettlementsSkeleton } from "@/components/house/settlements/partner-settlements-skeleton";
import type { PeriodType } from "@/types/partner-settlements";

interface PageProps {
  params: Promise<{ houseSlug: string }>;
  searchParams: Promise<{ period?: string; from?: string; to?: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { houseSlug } = await params;
  const t = await getTranslations("house.settlements");
  return {
    title: t("metaTitle", { houseSlug }),
    description: t("metaDescription"),
  };
}

async function PartnerSettlementsContent({ params, searchParams }: PageProps) {
  const { houseSlug } = await params;
  const authCtx = await guardHouseRoute({ houseSlug });
  const houseId = authCtx.houseId;

  if (!houseId) {
    notFound();
  }

  const queryParams = await searchParams;

  const validPeriods: PeriodType[] = ["week", "month", "last30", "custom"];
  const period: PeriodType =
    queryParams.period && validPeriods.includes(queryParams.period as PeriodType)
      ? (queryParams.period as PeriodType)
      : "month";

  const settlementsRes = await getPartnerSettlements({
    houseId,
    period,
    from: queryParams.from,
    to: queryParams.to,
  });

  if (!settlementsRes.ok) {
    const t = await getTranslations("house.settlements");
    return (
      <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-start gap-3 font-sans">
        <AlertCircle className="size-5 shrink-0 mt-0.5 text-destructive" />
        <div>
          <h2 className="font-bold text-base mb-1 font-display">{t("errorTitle")}</h2>
          <p className="text-xs leading-relaxed">{settlementsRes.error}</p>
        </div>
      </div>
    );
  }

  return <SettlementsView data={settlementsRes.value} />;
}

export default function PartnerSettlementsPage({
  params,
  searchParams,
}: PageProps) {
  return (
    <div className="space-y-6 sm:space-y-8 pb-24 sm:pb-28 font-sans">
      <PartnerSettlementsHeader />
      <Suspense fallback={<PartnerSettlementsSkeleton hideHeader />}>
        <PartnerSettlementsContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
