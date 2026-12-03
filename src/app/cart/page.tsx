import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { CartView } from "@/components/cart/cart-view";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cart");
  return constructMetadata({
    title: t("title"),
    description: t("metaDescription"),
    noIndex: true,
  });
}

export default function CartPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col">
        <CartView />
      </main>
      <Footer />
    </div>
  );
}
