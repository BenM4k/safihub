import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { CartSkeleton } from "@/components/cart/cart-skeleton";

export default function CartLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col">
        <CartSkeleton />
      </main>
      <Footer />
    </div>
  );
}
