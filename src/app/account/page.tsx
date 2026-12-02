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
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account");
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    noIndex: true,
  });
}

async function AccountContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/account");
  }

  const [accountRes, neighborhoods, t] = await Promise.all([
    getCustomerAccountData(user.id),
    getCachedNeighborhoods(),
    getTranslations("account"),
  ]);

  if (!accountRes.ok) {
    redirect("/login?callbackUrl=/account");
  }

  const { user: profile, addresses, consents } = accountRes.value;
  const servedNeighborhoods = neighborhoods.filter(
    (n) => n.status === "served"
  );

  return (
    <div className="space-y-8 animate-enter">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-heading tracking-tight">
          {t("title")}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          {t("subtitle")}
        </p>
      </div>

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

export default function AccountPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 py-10 px-4 sm:px-6 max-w-4xl mx-auto w-full">
        <Suspense fallback={<AccountSkeleton />}>
          <AccountContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
