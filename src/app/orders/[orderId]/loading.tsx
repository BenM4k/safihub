import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { OrderDetailSkeleton } from "@/components/orders/detail/order-detail-skeleton";

export default function OrderDetailLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <OrderDetailSkeleton />
      </main>
      <Footer />
    </div>
  );
}
