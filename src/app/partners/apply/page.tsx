import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Sparkles } from "lucide-react";
import { getCachedNeighborhoods } from "@/lib/cached-data";
import { PartnerApplicationForm } from "@/components/partner/partner-application-form";
import { PartnerBenefits } from "@/components/partner/partner-benefits";
import { Skeleton } from "@/components/ui/skeleton";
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
  const [t, tNav] = await Promise.all([
    getTranslations("partnerApply"),
    getTranslations("nav"),
  ]);

  const breadcrumbsJsonLd = createBreadcrumbJsonLd([
    { name: tNav("home"), path: "/" },
    { name: t("breadcrumb"), path: "/partners/apply" },
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsJsonLd) }}
      />
      <SessionNavbar variant="solid" />
      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 stack gap-3 animate-enter">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mx-auto">
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>{t("networkBadge")}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-heading tracking-tight">
              {t("title")}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              {t("subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2">
              <Suspense
                fallback={
                  <div className="bg-card rounded-2xl border border-border p-6 sm:p-8 space-y-5">
                    <Skeleton className="h-8 w-56 rounded-lg" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Skeleton className="h-11 w-full rounded-xl" />
                      <Skeleton className="h-11 w-full rounded-xl" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Skeleton className="h-11 w-full rounded-xl" />
                      <Skeleton className="h-11 w-full rounded-xl" />
                    </div>
                    <Skeleton className="h-24 w-full rounded-xl" />
                    <Skeleton className="h-12 w-full rounded-xl" />
                  </div>
                }
              >
                <PartnerApplicationFormStream />
              </Suspense>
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
