import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { guardHouseRoute } from "@/services/auth";
import {
  getHouseBySlug,
  getWaitingAcceptanceCount,
  getHouseChecklistDerivation,
  getPartnerOnboarding,
} from "@/dal";
import { PartnerShell } from "@/components/house/partner-shell";
import { PartnerShellFallback } from "@/components/house/partner-shell-fallback";
import { constructMetadata } from "@/lib/seo";

export const metadata: Metadata = constructMetadata({
  title: "Atelier Partenaire",
  description: "Tableau de bord de gestion de pressing SafiHub.",
  noIndex: true,
});

interface PartnerWorkspaceLayoutProps {
  children: ReactNode;
  params: Promise<{ houseSlug: string }>;
}

async function PartnerWorkspaceShell({
  children,
  params,
}: PartnerWorkspaceLayoutProps) {
  const { houseSlug } = await params;

  // Guard enforcing membership and returning 404 for unauthorized non-members (AC 23)
  const authCtx = await guardHouseRoute({ houseSlug });

  const house = await getHouseBySlug(houseSlug);
  if (!house) {
    notFound();
  }

  const [waitingCount, checklist, onboarding] = await Promise.all([
    getWaitingAcceptanceCount(house.id),
    getHouseChecklistDerivation(house.id),
    getPartnerOnboarding(authCtx.user.id),
  ]);

  return (
    <PartnerShell
      houseSlug={houseSlug}
      houseName={house.name}
      isPaused={house.isPaused}
      isAdminOverride={authCtx.isAdminOverride}
      memberships={authCtx.memberships}
      user={{
        id: authCtx.user.id,
        name: authCtx.user.name,
        email: authCtx.user.email,
        role: authCtx.user.role,
      }}
      waitingCount={waitingCount}
      checklist={checklist}
      onboarding={onboarding}
    >
      {children}
    </PartnerShell>
  );
}

export default function PartnerWorkspaceLayout({
  children,
  params,
}: PartnerWorkspaceLayoutProps) {
  return (
    <Suspense fallback={<PartnerShellFallback />}>
      <PartnerWorkspaceShell params={params}>{children}</PartnerWorkspaceShell>
    </Suspense>
  );
}
