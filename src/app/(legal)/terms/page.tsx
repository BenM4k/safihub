import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LegalPageHeader } from "@/components/legal/legal-page-header";
import { TermsDefinitions } from "@/components/legal/terms/terms-definitions";
import { TermsOrderLifecycle } from "@/components/legal/terms/terms-order-lifecycle";
import { TermsPricingPayment } from "@/components/legal/terms/terms-pricing-payment";
import { TermsLiabilityDisputes } from "@/components/legal/terms/terms-liability-disputes";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.terms");
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/terms",
  });
}

export default function TermsPage() {
  return (
    <article className="space-y-16 sm:space-y-24 lg:space-y-28">
      <LegalPageHeader activeTab="terms" />
      <TermsDefinitions />
      <TermsOrderLifecycle />
      <TermsPricingPayment />
      <TermsLiabilityDisputes />
    </article>
  );
}
