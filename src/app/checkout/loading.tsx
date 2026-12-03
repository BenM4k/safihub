import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { CheckoutSkeleton } from "@/components/checkout/checkout-skeleton";

export default function CheckoutLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <CheckoutSkeleton />
      </main>
      <Footer />
    </div>
  );
}
