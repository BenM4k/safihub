import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LegalPageHeader } from "@/components/legal/legal-page-header";
import { TermsDefinitions } from "@/components/legal/terms/terms-definitions";
import { TermsOrderLifecycle } from "@/components/legal/terms/terms-order-lifecycle";
import { TermsPricingPayment } from "@/components/legal/terms/terms-pricing-payment";
import { TermsLiabilityDisputes } from "@/components/legal/terms/terms-liability-disputes";
import { constructMetadata } from "@/lib/seo";
import { DEFAULT_LOCALE, isValidLocale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const [rawLocale, t] = await Promise.all([
    getLocale(),
    getTranslations("legal.terms"),
  ]);
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/terms",
    locale,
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
