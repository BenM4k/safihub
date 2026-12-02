import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/services/auth";
import { getCustomerOrdersList } from "@/services/order";
import { OrdersListView } from "@/components/orders/orders-list-view";
import { OrdersListSkeleton } from "@/components/orders/orders-list-skeleton";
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

  const [orders, sp, t] = await Promise.all([
    getCustomerOrdersList(user.id),
    searchParams ?? Promise.resolve({ tab: undefined }),
    getTranslations("orders"),
  ]);

  const initialTab = sp?.tab === "past" ? "past" : "active";

  return (
    <div className="max-w-5xl mx-auto w-full flex-1 flex flex-col space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition mb-2"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>{t("backHome")}</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-heading tracking-tight">
            {t("title")}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>

        <Link
          href="/houses"
          className="inline-flex items-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs sm:text-sm hover:bg-primary-hover transition shadow-sm w-fit press"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>{t("newOrder")}</span>
        </Link>
      </div>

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
        <Suspense fallback={<OrdersListSkeleton />}>
          <CustomerOrdersContent searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
