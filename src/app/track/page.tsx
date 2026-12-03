import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/services/auth";
import { getCustomerOrdersList } from "@/services/order";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { TrackLookupCard } from "@/components/track/track-lookup-card";
import { constructMetadata } from "@/lib/seo";
import { createBreadcrumbJsonLd } from "@/lib/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("track");
  return constructMetadata({
    title: t("searchTitle"),
    description: t("searchSubtitle"),
    path: "/track",
  });
}

async function TrackBreadcrumbsJsonLd() {
  const t = await getTranslations("track");
  const breadcrumbsJsonLd = createBreadcrumbJsonLd([
    { name: t("backHome"), path: "/" },
    { name: t("searchTitle"), path: "/track" },
  ]);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsJsonLd) }}
    />
  );
}

async function TrackLookupContent() {
  const user = await getCurrentUser();
  const orders = user ? await getCustomerOrdersList(user.id) : [];
  return <TrackLookupCard recentOrders={orders} />;
}

export default function TrackLookupPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Suspense fallback={null}>
        <TrackBreadcrumbsJsonLd />
      </Suspense>
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col">
        <Suspense fallback={<TrackLookupCard recentOrders={[]} />}>
          <TrackLookupContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
