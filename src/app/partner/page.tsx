import { Suspense } from "react";
import { redirect } from "next/navigation";
import { guardHouseRoute } from "@/services/auth";
import { getHouses } from "@/dal";
import {
  PartnerChooserMemberships,
  PartnerChooserAdmin,
  PartnerChooserEmpty,
  PartnerChooserSkeleton,
} from "@/components/house/chooser";
import type { Metadata } from "next";
import { constructMetadata } from "@/lib/seo";

export const metadata: Metadata = constructMetadata({
  title: "Espace Partenaire Pressing",
  description: "Sélectionnez votre atelier de pressing pour accéder à votre tableau de bord.",
  noIndex: true,
});

async function PartnerChooserContent() {
  const authCtx = await guardHouseRoute();

  // If house user with exactly one membership, redirect immediately
  if (
    authCtx.user.role === "house" &&
    authCtx.memberships &&
    authCtx.memberships.length === 1
  ) {
    redirect(`/partner/${authCtx.memberships[0].houseSlug}`);
  }

  // If house user with multiple memberships
  if (
    authCtx.user.role === "house" &&
    authCtx.memberships &&
    authCtx.memberships.length > 1
  ) {
    return <PartnerChooserMemberships memberships={authCtx.memberships} />;
  }

  // If admin user, show all houses with admin delegated access
  if (authCtx.user.role === "admin") {
    const allHouses = await getHouses();
    return <PartnerChooserAdmin houses={allHouses} />;
  }

  // Default empty state if no memberships assigned
  return <PartnerChooserEmpty />;
}

/**
 * Route page for /partner - routes user to their single house or presents the chooser.
 */
export default function PartnerChooserPage() {
  return (
    <Suspense fallback={<PartnerChooserSkeleton />}>
      <PartnerChooserContent />
    </Suspense>
  );
}
