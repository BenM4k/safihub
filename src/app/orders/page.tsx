import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/services/auth";
import { getCustomerOrdersList } from "@/services/order";
import { OrdersListView } from "@/components/orders/orders-list-view";
import { OrdersListSkeleton } from "@/components/orders/orders-list-skeleton";
import { OrdersPageHeader } from "@/components/orders/orders-page-header";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("orders");
  return constructMetadata({
    title: t("title"),
    description: t("metaDescription"),
    noIndex: true,
  });
}

interface CustomerOrdersPageProps {
  searchParams?: Promise<{
    tab?: "active" | "past";
  }>;
}

async function CustomerOrdersContent({
  searchParams,
}: CustomerOrdersPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/orders");
  }

  const [orders, sp] = await Promise.all([
    getCustomerOrdersList(user.id),
    searchParams ?? Promise.resolve({ tab: undefined }),
  ]);

  const initialTab = sp?.tab === "past" ? "past" : "active";

  return (
    <div className="animate-enter">
      <OrdersListView orders={orders} initialTab={initialTab} />
    </div>
  );
}

export default function CustomerOrdersPage({
  searchParams,
}: CustomerOrdersPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto w-full flex-1 flex flex-col space-y-6">
          <OrdersPageHeader />
          <Suspense fallback={<OrdersListSkeleton hideHeader />}>
            <CustomerOrdersContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
