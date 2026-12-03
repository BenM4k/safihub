import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { getCurrentUser } from "@/services/auth";
import { getCustomerAccountData } from "@/services/customer/account.service";
import { getCachedNeighborhoods } from "@/lib/cached-data";
import { ProfileForm } from "@/components/account/profile-form";
import { AddressesList } from "@/components/account/addresses-list";
import { ConsentsHistory } from "@/components/account/consents-history";
import { PasskeyManagerCard } from "@/components/auth/passkey-manager-card";
import { AccountSkeleton } from "@/components/account/account-skeleton";
import { AccountPageHeader } from "@/components/account/account-page-header";
import { constructMetadata } from "@/lib/seo";
import type { NeighborhoodRecord } from "@/dal";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account");
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    noIndex: true,
  });
}

async function AccountContent({
  servedNeighborhoods,
}: {
  servedNeighborhoods: NeighborhoodRecord[];
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/account");
  }

  const accountRes = await getCustomerAccountData(user.id);
  if (!accountRes.ok) {
    redirect("/login?callbackUrl=/account");
  }

  const { user: profile, addresses, consents } = accountRes.value;

  return (
    <div className="space-y-8 animate-enter">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ProfileForm user={profile} />
        <AddressesList
          addresses={addresses}
          neighborhoods={servedNeighborhoods}
          defaultPhone={profile.contactPhone || ""}
        />
      </div>

      <PasskeyManagerCard />

      <ConsentsHistory consents={consents} />
    </div>
  );
}

export default async function AccountPage() {
  const neighborhoods = await getCachedNeighborhoods();
  const servedNeighborhoods = neighborhoods.filter(
    (n) => n.status === "served"
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 py-10 px-4 sm:px-6 max-w-4xl mx-auto w-full">
        <div className="space-y-8">
          <AccountPageHeader />
          <Suspense fallback={<AccountSkeleton hideHeader />}>
            <AccountContent servedNeighborhoods={servedNeighborhoods} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
