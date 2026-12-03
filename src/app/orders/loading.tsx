import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { OrdersListSkeleton } from "@/components/orders/orders-list-skeleton";
import { OrdersPageHeader } from "@/components/orders/orders-page-header";

export default function OrdersLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto w-full flex-1 flex flex-col space-y-6">
          <OrdersPageHeader />
          <OrdersListSkeleton hideHeader />
        </div>
      </main>
      <Footer />
    </div>
  );
}
