import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LegalPageHeader } from "@/components/legal/legal-page-header";
import { LegalPageSkeleton } from "@/components/legal/legal-page-skeleton";
import { ConsentPolicyHero } from "@/components/legal/consent/consent-policy-hero";
import { ConsentCaptureRules } from "@/components/legal/consent/consent-capture-rules";
import { ConsentStorageLifecycle } from "@/components/legal/consent/consent-storage-lifecycle";
import { ConsentCustomerRights } from "@/components/legal/consent/consent-customer-rights";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.consent");
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/consent",
  });
}

async function PhotoConsentContent() {
  const t = await getTranslations("consentPage");
  return (
    <article className="space-y-16 sm:space-y-24 lg:space-y-28">
      <LegalPageHeader
        badge={t("headerBadge")}
        title={t("headerTitle")}
        description={t("headerDescription")}
        activeTab="consent"
      />
      <ConsentPolicyHero />
      <ConsentCaptureRules />
      <ConsentStorageLifecycle />
      <ConsentCustomerRights />
    </article>
  );
}

export default function PhotoConsentPage() {
  return (
    <Suspense fallback={<LegalPageSkeleton />}>
      <PhotoConsentContent />
    </Suspense>
  );
}
