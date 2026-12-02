import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { z } from "zod";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/services/auth";
import {
  getCustomerOrderDetail,
  isOrderDisputeEligible,
} from "@/services/order";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { DisputeForm } from "@/components/disputes/dispute-form";
import { DisputeSkeleton } from "@/components/disputes/dispute-skeleton";
import { Button } from "@/components/ui/button";
import { constructMetadata } from "@/lib/seo";

const uuidSchema = z.string().uuid();

interface OrderDisputePageProps {
  params: Promise<{ orderId: string }>;
}

export async function generateMetadata({
  params,
}: OrderDisputePageProps): Promise<Metadata> {
  const [{ orderId }, t] = await Promise.all([
    params,
    getTranslations("disputes"),
  ]);
  return constructMetadata({
    title: t("metaTitle", { id: orderId.slice(0, 8) }),
    description: t("metaDescription"),
    noIndex: true,
  });
}

async function OrderDisputeContent({ params }: OrderDisputePageProps) {
  const [{ orderId }, user, t] = await Promise.all([
    params,
    getCurrentUser(),
    getTranslations("disputes"),
  ]);

  if (!uuidSchema.safeParse(orderId).success) {
    notFound();
  }

  if (!user) {
    redirect(`/login?callbackUrl=/orders/${orderId}/dispute`);
  }

  const res = await getCustomerOrderDetail(orderId, user.id);
  if (!res.ok) {
    notFound();
  }

  const { order } = res.value;
  const eligible = isOrderDisputeEligible(order.status);

  return (
    <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 space-y-6 animate-enter">
      <Link
        href={`/orders/${order.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        <span>{t("backToOrder")}</span>
      </Link>

      {eligible ? (
        <DisputeForm orderId={order.id} orderCode={order.code} />
      ) : (
        <div className="bg-card rounded-3xl border border-border p-8 text-center space-y-4 shadow-xs">
          <div className="size-14 rounded-2xl bg-warning/10 text-warning flex items-center justify-center mx-auto">
            <AlertCircle className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-black text-heading">
            {t("ineligibleTitle")}
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            {t("ineligibleDesc")}
          </p>
          <Button asChild variant="primary" className="min-h-11 press">
            <Link href={`/orders/${order.id}`}>{t("backToOrder")}</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

export default function OrderDisputePage({ params }: OrderDisputePageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col py-8 sm:py-12">
        <Suspense fallback={<DisputeSkeleton />}>
          <OrderDisputeContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
