"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Image as ImageIcon, ShieldAlert } from "lucide-react";
import type { PhotoWithSignedUrl } from "@/services/storage";

const PhotoLightbox = dynamic(
  () => import("./photo-lightbox").then((m) => m.PhotoLightbox),
  { ssr: false }
);

interface OrderPhotosGalleryProps {
  photos: PhotoWithSignedUrl[];
  className?: string;
}

interface PhotoGridSectionProps {
  title: string;
  alt: string;
  photos: PhotoWithSignedUrl[];
  onSelect: (photo: PhotoWithSignedUrl) => void;
}

function PhotoGridSection({
  title,
  alt,
  photos,
  onSelect,
}: PhotoGridSectionProps) {
  if (photos.length === 0) return null;

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {title} ({photos.length})
      </h4>
      <div className="grid grid-cols-3 gap-2">
        {photos.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => onSelect(photo)}
            className="group relative aspect-square rounded-xl overflow-hidden bg-muted border border-border hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring cursor-pointer press"
          >
            <Image
              src={photo.downloadUrl}
              alt={alt}
              fill
              sizes="(max-width: 768px) 33vw, 120px"
              unoptimized
              className="object-cover transition-transform group-hover:scale-105"
              loading="lazy"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function OrderPhotosGallery({
  photos,
  className,
}: OrderPhotosGalleryProps) {
  const t = useTranslations("photos");
  const [selectedPhoto, setSelectedPhoto] =
    useState<PhotoWithSignedUrl | null>(null);

  if (photos.length === 0) {
    return (
      <div
        className={`p-4 bg-muted/40 border border-border rounded-2xl text-center space-y-1 text-muted-foreground text-xs ${
          className ?? ""
        }`}
      >
        <ImageIcon className="size-5 mx-auto text-muted-foreground/70" />
        <p>{t("noPhotos")}</p>
      </div>
    );
  }

  const pickupPhotos = photos.filter((p) => p.type === "pickup_condition");
  const deliveryPhotos = photos.filter((p) => p.type === "delivery_proof");
  const disputePhotos = photos.filter((p) => p.type === "dispute");

  const selectedPhotoTitle =
    selectedPhoto?.type === "pickup_condition"
      ? t("pickupPhotosTitle")
      : selectedPhoto?.type === "delivery_proof"
        ? t("deliveryPhotosTitle")
        : t("disputePhotosTitle");

  return (
    <div className={`space-y-4 ${className ?? ""}`}>
      <div className="p-3 bg-info/10 border border-info/25 rounded-xl flex items-center gap-2 text-info text-[11px]">
        <ShieldAlert className="size-4 shrink-0" />
        <span>{t("privacyNotice")}</span>
      </div>

      <PhotoGridSection
        title={t("pickupPhotosTitle")}
        alt={t("photoAlt")}
        photos={pickupPhotos}
        onSelect={setSelectedPhoto}
      />

      <PhotoGridSection
        title={t("deliveryPhotosTitle")}
        alt={t("deliveryProofAlt")}
        photos={deliveryPhotos}
        onSelect={setSelectedPhoto}
      />

      <PhotoGridSection
        title={t("disputePhotosTitle")}
        alt={t("disputePhotoAlt")}
        photos={disputePhotos}
        onSelect={setSelectedPhoto}
      />

      {selectedPhoto && (
        <PhotoLightbox
          photo={selectedPhoto}
          title={selectedPhotoTitle}
          onClose={() => setSelectedPhoto(null)}
        />
      )}
    </div>
  );
}
