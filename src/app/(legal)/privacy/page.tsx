import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LegalPageHeader } from "@/components/legal/legal-page-header";
import { PrivacyDataCollected } from "@/components/legal/privacy/privacy-data-collected";
import { PrivacyFirewall } from "@/components/legal/privacy/privacy-firewall";
import { PrivacyPhotosMedia } from "@/components/legal/privacy/privacy-photos-media";
import { PrivacyRightsRetention } from "@/components/legal/privacy/privacy-rights-retention";
import { constructMetadata } from "@/lib/seo";
import { DEFAULT_LOCALE, isValidLocale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const [rawLocale, t] = await Promise.all([
    getLocale(),
    getTranslations("legal.privacy"),
  ]);
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/privacy",
    locale,
  });
}

export default function PrivacyPage() {
  return (
    <article className="space-y-16 sm:space-y-24 lg:space-y-28">
      <LegalPageHeader activeTab="privacy" />
      <PrivacyDataCollected />
      <PrivacyFirewall />
      <PrivacyPhotosMedia />
      <PrivacyRightsRetention />
    </article>
  );
}
