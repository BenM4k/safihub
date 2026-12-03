import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCachedNeighborhoods } from "@/lib/cached-data";
import { PartnerApplicationForm } from "@/components/partner/partner-application-form";
import { PartnerApplyHero } from "@/components/partner/partner-apply-hero";
import { PartnerBenefits } from "@/components/partner/partner-benefits";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { constructMetadata } from "@/lib/seo";
import { createBreadcrumbJsonLd } from "@/lib/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("partnerApply.meta");
  return constructMetadata({
    title: t("title"),
    description: t("description"),
    path: "/partners/apply",
  });
}

async function PartnerApplyBreadcrumbsJsonLd() {
  const [t, tNav] = await Promise.all([
    getTranslations("partnerApply"),
    getTranslations("nav"),
  ]);

  const breadcrumbsJsonLd = createBreadcrumbJsonLd([
    { name: tNav("home"), path: "/" },
    { name: t("breadcrumb"), path: "/partners/apply" },
  ]);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsJsonLd) }}
    />
  );
}

async function PartnerApplicationFormStream() {
  const neighborhoods = await getCachedNeighborhoods();
  return (
    <PartnerApplicationForm
      neighborhoods={neighborhoods.map((n) => ({
        id: n.id,
        name: n.name,
      }))}
    />
  );
}

export default async function PartnerApplyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Suspense fallback={null}>
        <PartnerApplyBreadcrumbsJsonLd />
      </Suspense>
      <SessionNavbar variant="solid" />
      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <PartnerApplyHero />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2">
              <PartnerApplicationFormStream />
            </div>
            <aside className="lg:col-span-1 lg:sticky lg:top-28">
              <PartnerBenefits />
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
