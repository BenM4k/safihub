import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LegalPageHeader } from "@/components/legal/legal-page-header";
import { SecurityOverviewArch } from "@/components/legal/security/security-overview-arch";
import { SecurityCashLedger } from "@/components/legal/security/security-cash-ledger";
import { SecurityOfflineAntiFraud } from "@/components/legal/security/security-offline-anti-fraud";
import { SecurityVulnerabilityDisclosure } from "@/components/legal/security/security-vulnerability-disclosure";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.security");
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/security",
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
