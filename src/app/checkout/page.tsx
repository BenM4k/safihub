import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { getCurrentUser } from "@/services/auth";
import { getCustomerSavedAddresses } from "@/services/customer/account.service";
import { getCachedNeighborhoods } from "@/lib/cached-data";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { CheckoutSkeleton } from "@/components/checkout/checkout-skeleton";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("checkout");
  return constructMetadata({
    title: t("title"),
    description: t("metaDescription"),
    noIndex: true,
  });
}

async function CheckoutContent() {
  const user = await getCurrentUser();
  const [savedAddresses, neighborhoods] = await Promise.all([
    user ? getCustomerSavedAddresses(user.id) : Promise.resolve([]),
    getCachedNeighborhoods(),
  ]);

  const checkoutUser = user
    ? {
        id: user.id,
        name: user.name,
        email: user.email,
        contactPhone: user.contactPhone ?? null,
      }
    : null;

  return (
    <CheckoutForm
      user={checkoutUser}
      savedAddresses={savedAddresses}
      neighborhoods={neighborhoods}
    />
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <Suspense fallback={<CheckoutSkeleton />}>
          <CheckoutContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
