import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LegalPageHeader } from "@/components/legal/legal-page-header";
import { SecurityOverviewArch } from "@/components/legal/security/security-overview-arch";
import { SecurityCashLedger } from "@/components/legal/security/security-cash-ledger";
import { SecurityOfflineAntiFraud } from "@/components/legal/security/security-offline-anti-fraud";
import { SecurityVulnerabilityDisclosure } from "@/components/legal/security/security-vulnerability-disclosure";
import { constructMetadata } from "@/lib/seo";
import { DEFAULT_LOCALE, isValidLocale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const [rawLocale, t] = await Promise.all([
    getLocale(),
    getTranslations("legal.security"),
  ]);
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/security",
    locale,
  });
}

export default function SecurityPage() {
  return (
    <article className="space-y-16 sm:space-y-24 lg:space-y-28">
      <LegalPageHeader activeTab="security" />
      <SecurityOverviewArch />
      <SecurityCashLedger />
      <SecurityOfflineAntiFraud />
      <SecurityVulnerabilityDisclosure />
    </article>
  );
}
