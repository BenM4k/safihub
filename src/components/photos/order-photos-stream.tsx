import { getOrderPhotosWithSignedUrlsService } from "@/services/storage";
import { OrderPhotosGallery } from "./order-photos-gallery";

/**
 * Compact skeleton placeholder while R2 presigned photo URLs stream in.
 */
export function OrderPhotosSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4"
    >
      <div className="h-4 w-44 rounded bg-muted animate-shimmer" />
      <div className="grid grid-cols-3 gap-2.5">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-square rounded-xl bg-muted animate-shimmer"
          />
        ))}
      </div>
    </div>
  );
}

interface OrderPhotosStreamProps {
  orderId: string;
  user?: { id: string; role?: string | null };
  guestToken?: string;
}

/**
 * Async Server Component that presigns and streams order photos independently
 * inside its own `<Suspense>` boundary so R2 signing never blocks order details.
 */
export async function OrderPhotosStream({
  orderId,
  user,
  guestToken,
}: OrderPhotosStreamProps) {
  const photosRes = await getOrderPhotosWithSignedUrlsService({
    user: user ? { id: user.id, role: user.role ?? "customer" } : undefined,
    orderId,
    guestToken,
  });
  const photos = photosRes.ok ? photosRes.value : [];

  return <OrderPhotosGallery photos={photos} />;
}
