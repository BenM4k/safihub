import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/services/auth";
import { getRoleCta } from "@/lib/role-cta";
import { RoleCtaLink } from "./role-cta-link";

async function ResolvedSessionCta() {
  await connection();
  const user = await getCurrentUser();
  const cta = getRoleCta(user);
  return <RoleCtaLink roleKey={cta.roleKey} href={cta.href} />;
}

/**
 * Streams a role-specific primary CTA inside a narrow Suspense leaf so the
 * surrounding static Hero, TrustBanner, and Services sections prerender in full.
 */
export function SessionCtaLink() {
  return (
    <Suspense fallback={<RoleCtaLink roleKey="guest" href="/houses" />}>
      <ResolvedSessionCta />
    </Suspense>
  );
}
