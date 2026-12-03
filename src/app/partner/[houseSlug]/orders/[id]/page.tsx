import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { guardHouseRoute } from "@/services/auth";
import { getHouseOrderDetail } from "@/services/house";
import { getOrderPhotosWithSignedUrlsService } from "@/services/storage";
import { OrderDetailHeader } from "@/components/house/orders/order-detail-header";
import { OrderDetailItems } from "@/components/house/orders/order-detail-items";
import { ReceptionCountForm } from "@/components/house/orders/reception-count-form";
import { MarkReadyButton } from "@/components/house/orders/mark-ready-button";
import { PartnerOrderDetailSkeleton } from "@/components/house/orders/partner-order-detail-skeleton";
import { OrderPhotosGallery } from "@/components/photos/order-photos-gallery";
import { OrderPhotosSkeleton } from "@/components/photos/order-photos-stream";

interface PageProps {
  params: Promise<{ houseSlug: string; id: string }>;
}

async function PartnerOrderPhotosSection({
  orderId,
  user,
}: {
  orderId: string;
  user: { id: string; role: string };
}) {
  const [photosRes, t] = await Promise.all([
    getOrderPhotosWithSignedUrlsService({ user, orderId }),
    getTranslations("house.orders"),
  ]);
  const photos = photosRes.ok ? photosRes.value : [];

  if (photos.length === 0) {
    return null;
  }

  return (
    <div className="bg-card rounded-2xl border border-border p-5 shadow-xs space-y-3">
      <h2 className="text-sm font-bold text-heading uppercase tracking-wider">
        {t("orderPhotos", { count: photos.length })}
      </h2>
      <OrderPhotosGallery photos={photos} />
    </div>
  );
}

async function PartnerOrderDetailContent({ params }: PageProps) {
  const { houseSlug, id } = await params;
  const [t, authCtx] = await Promise.all([
    getTranslations("house.orders"),
    guardHouseRoute({ houseSlug }),
  ]);
  const houseId = authCtx.houseId;

  if (!houseId) {
    notFound();
  }

  const detailRes = await getHouseOrderDetail(houseId, id);
  if (!detailRes.ok) {
    notFound();
  }

  const { order, items } = detailRes.value;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <Link
          href={`/partner/${houseSlug}/orders`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition mb-3"
        >
          <ArrowLeft className="size-3.5" />
          <span>{t("backToOrders")}</span>
        </Link>
      </div>

      {/* Header with order code, restricted customer view (AC 15), status & transition actions */}
      <OrderDetailHeader order={order} />

      {/* Items list with declared / counted quantities */}
      <OrderDetailItems items={items} />

      {/* Order photos gallery (streamed independently so R2 presigning does not block order details) */}
      <Suspense fallback={<OrderPhotosSkeleton />}>
        <PartnerOrderPhotosSection
          orderId={id}
          user={{ id: authCtx.user.id, role: authCtx.user.role }}
        />
      </Suspense>

      {/* Reception item count check if order arrived at house (AC 10) */}
      {order.status === "received" && (
        <ReceptionCountForm orderId={order.id} houseId={houseId} items={items} />
      )}

      {/* Mark ready button for washing status */}
      {order.status === "washing" && (
        <MarkReadyButton orderId={order.id} houseId={houseId} />
      )}
    </div>
  );
}

export default function PartnerOrderDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PartnerOrderDetailSkeleton />}>
      <PartnerOrderDetailContent params={params} />
    </Suspense>
  );
}
