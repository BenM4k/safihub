import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { z } from "zod";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { getCurrentUser } from "@/services/auth";
import {
  ACTIVE_ORDER_STATUSES,
  getCustomerOrderDetail,
  isOrderDisputeEligible,
} from "@/services/order";
import { DeliveryCodeBadge } from "@/components/track/delivery-code-badge";
import { OrderHeader } from "@/components/orders/detail/order-header";
import { OrderItemsCard } from "@/components/orders/detail/order-items-card";
import { OrderStatusTimeline } from "@/components/orders/detail/order-status-timeline";
import { OrderCancelCard } from "@/components/orders/detail/order-cancel-card";
import { ExpiredSwitchCard } from "@/components/orders/detail/expired-switch-card";
import { PriceAdjustmentCard } from "@/components/orders/detail/price-adjustment-card";
import { DeliverySlotConfirmationCard } from "@/components/orders/detail/delivery-slot-confirmation-card";
import { ReorderDetailButton } from "@/components/orders/detail/reorder-detail-button";
import { OrderDetailSkeleton } from "@/components/orders/detail/order-detail-skeleton";
import {
  OrderPhotosSkeleton,
  OrderPhotosStream,
} from "@/components/photos/order-photos-stream";
import { constructMetadata } from "@/lib/seo";

const uuidSchema = z.string().uuid();

interface OrderDetailPageProps {
  params: Promise<{ orderId: string }>;
}

export async function generateMetadata({
  params,
}: OrderDetailPageProps): Promise<Metadata> {
  const [{ orderId }, t] = await Promise.all([
    params,
    getTranslations("orders"),
  ]);
  return constructMetadata({
    title: t("detailMetaTitle", { id: orderId.slice(0, 8) }),
    description: t("detailMetaDescription"),
    noIndex: true,
  });
}

async function OrderDetailContent({ params }: OrderDetailPageProps) {
  const [{ orderId }, user, t] = await Promise.all([
    params,
    getCurrentUser(),
    getTranslations("orders"),
  ]);

  if (!uuidSchema.safeParse(orderId).success) {
    notFound();
  }

  if (!user) {
    redirect(`/login?callbackUrl=/orders/${orderId}`);
  }

  const res = await getCustomerOrderDetail(orderId, user.id);
  if (!res.ok) {
    notFound();
  }

  const { order, items, events } = res.value;
  const canDispute = isOrderDisputeEligible(order.status);

  return (
    <div className="max-w-5xl mx-auto w-full flex-1 flex flex-col space-y-6 animate-enter">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>{t("allMyOrders")}</span>
        </Link>

        {canDispute && (
          <Link
            href={`/orders/${order.id}/dispute`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-destructive transition"
          >
            <AlertCircle className="size-3.5 text-destructive" aria-hidden="true" />
            <span>{t("reportProblem")}</span>
          </Link>
        )}
      </div>

      <DeliveryCodeBadge code={order.deliveryConfirmationCode} />

      <OrderHeader order={order} />

      <ReorderDetailButton
        orderId={order.id}
        isPast={!(ACTIVE_ORDER_STATUSES as readonly string[]).includes(order.status)}
      />

      {order.status === "expired" && (
        <ExpiredSwitchCard
          order={{
            id: order.id,
            status: order.status,
            houseId: order.houseId,
            houseName: order.houseName,
            neighborhoodId: order.neighborhoodId,
          }}
          items={items}
        />
      )}

      <PriceAdjustmentCard
        orderId={order.id}
        status={order.status}
        totalDue={order.totalDue}
        items={items}
        method="app"
      />

      <DeliverySlotConfirmationCard
        orderId={order.id}
        status={order.status}
        deliverySlotStart={order.deliverySlotStart}
        deliverySlotEnd={order.deliverySlotEnd}
        method="app"
      />

      <OrderCancelCard orderId={order.id} status={order.status} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="md:col-span-2 space-y-6">
          <OrderItemsCard
            items={items}
            currency={order.currency}
            itemsTotal={order.itemsTotal}
            deliveryFee={order.deliveryFee}
            totalDue={order.totalDue}
          />

          <Suspense fallback={<OrderPhotosSkeleton />}>
            <OrderPhotosStream
              orderId={order.id}
              user={{ id: user.id, role: user.role }}
            />
          </Suspense>
        </div>

        <div className="md:col-span-1">
          <OrderStatusTimeline events={events} currentStatus={order.status} />
        </div>
      </div>
    </div>
  );
}

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <Suspense fallback={<OrderDetailSkeleton />}>
          <OrderDetailContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
