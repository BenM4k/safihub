import { Suspense } from "react";
import { getCurrentUser } from "@/services/auth";
import { getRoleCta } from "@/lib/role-cta";
import { RoleCtaLink } from "./role-cta-link";

async function ResolvedSessionCta() {
  const user = await getCurrentUser();
  const cta = getRoleCta(user);
  return <RoleCtaLink roleKey={cta.roleKey} href={cta.href} />;
}

/**
 * Streams a role-specific primary CTA inside a narrow Suspense leaf while keeping
 * an interactive default `/houses` CTA link in the static shell.
 */
export function SessionCtaLink() {
  return (
    <Suspense fallback={<RoleCtaLink roleKey="guest" href="/houses" />}>
      <ResolvedSessionCta />
    </Suspense>
  );
}
