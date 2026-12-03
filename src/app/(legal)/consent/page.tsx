import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LegalPageHeader } from "@/components/legal/legal-page-header";
import { ConsentPolicyHero } from "@/components/legal/consent/consent-policy-hero";
import { ConsentCaptureRules } from "@/components/legal/consent/consent-capture-rules";
import { ConsentStorageLifecycle } from "@/components/legal/consent/consent-storage-lifecycle";
import { ConsentCustomerRights } from "@/components/legal/consent/consent-customer-rights";
import { constructMetadata } from "@/lib/seo";
import { DEFAULT_LOCALE, isValidLocale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const [rawLocale, t] = await Promise.all([
    getLocale(),
    getTranslations("legal.consent"),
  ]);
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/consent",
    locale,
  });
}

export default function PhotoConsentPage() {
  return (
    <article className="space-y-16 sm:space-y-24 lg:space-y-28">
      <LegalPageHeader activeTab="consent" />
      <ConsentPolicyHero />
      <ConsentCaptureRules />
      <ConsentStorageLifecycle />
      <ConsentCustomerRights />
    </article>
  );
}
