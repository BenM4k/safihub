import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { getCurrentUser } from "@/services/auth";
import { getCachedNeighborhoods } from "@/lib/cached-data";
import { CoverageInfoCard } from "@/components/coverage/coverage-info-card";
import { CoverageRequestForm } from "@/components/coverage/coverage-request-form";
import { Skeleton } from "@/components/ui/skeleton";
import { constructMetadata } from "@/lib/seo";
import { createBreadcrumbJsonLd } from "@/lib/json-ld";
import type { NeighborhoodRecord } from "@/dal";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("coverage.meta");
  return constructMetadata({
    title: t("title"),
    description: t("description"),
    path: "/coverage",
  });
}

interface CoveragePageProps {
  searchParams: Promise<{ neighborhoodId?: string }>;
}

async function CoverageBreadcrumbsJsonLd() {
  const tNav = await getTranslations("nav");
  const breadcrumbsJsonLd = createBreadcrumbJsonLd([
    { name: tNav("home"), path: "/" },
    { name: tNav("coverage"), path: "/coverage" },
  ]);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsJsonLd) }}
    />
  );
}

async function CoverageFormStream({
  searchParams,
  neighborhoods,
}: CoveragePageProps & { neighborhoods: NeighborhoodRecord[] }) {
  const [{ neighborhoodId }, user] = await Promise.all([
    searchParams,
    getCurrentUser(),
  ]);

  return (
    <CoverageRequestForm
      neighborhoods={neighborhoods}
      initialNeighborhoodId={neighborhoodId}
      defaultPhone={user?.contactPhone || ""}
    />
  );
}

export default async function CoveragePage({ searchParams }: CoveragePageProps) {
  const neighborhoods = await getCachedNeighborhoods();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Suspense fallback={null}>
        <CoverageBreadcrumbsJsonLd />
      </Suspense>
      <SessionNavbar variant="solid" />
      <main className="flex-1 py-12 px-4 sm:px-6 flex items-center justify-center">
        <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <CoverageInfoCard />
          </div>
          <div className="lg:col-span-6">
            <Suspense
              fallback={
                <div className="p-6 sm:p-8 bg-card rounded-3xl border border-border max-w-lg mx-auto space-y-5">
                  <Skeleton className="h-7 w-52 rounded-lg" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                </div>
              }
            >
              <CoverageFormStream
                searchParams={searchParams}
                neighborhoods={neighborhoods}
              />
            </Suspense>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
