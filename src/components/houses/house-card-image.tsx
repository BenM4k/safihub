"use client";

import { useState } from "react";
import Image from "next/image";
import { Heart, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "@ui-sdk/react/toast";
import { normalizeStorageUrl } from "@/lib/storage-url";
import { DEFAULT_IMAGE_BLUR_DATA_URL } from "@/lib/image-blur";
import {
  extractClosingTimeDisplay,
  formatHoursRangeDisplay,
} from "@/lib/hours-utils";
import type { TodayHoursStatus } from "@/dal";

interface HouseCardImageProps {
  imageUrl: string;
  name: string;
  isOpenNow: boolean;
  todayHoursText: string;
  todayHoursStatus?: TodayHoursStatus;
  targetSlug: string;
  priority?: boolean;
}

/**
 * Full-bleed background cover photo with contrast scrim, top-left open status
 * pill, and top-right favorite/share actions for a partner house card.
 */
export function HouseCardImage({
  imageUrl,
  name,
  isOpenNow,
  todayHoursText,
  todayHoursStatus,
  targetSlug,
  priority = false,
}: HouseCardImageProps) {
  const t = useTranslations("customerHouses");
  const [isFavorited, setIsFavorited] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const displayUrl = normalizeStorageUrl(imageUrl) || imageUrl;

  const hasOpeningSegments =
    todayHoursStatus !== undefined
      ? todayHoursStatus === "open_segments"
      : Boolean(todayHoursText && /\d{2}:\d{2}/.test(todayHoursText));

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/houses/${targetSlug}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: name,
          text: t("shareText", { name }),
          url,
        });
      } catch {
        // Ignored if cancelled
      }
    } else if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        toast.success(t("shareLinkCopied"));
      } catch {
        toast.error(t("shareCopyFailed"));
      }
    } else {
      toast.error(t("clipboardUnavailable"));
    }
  };

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !isFavorited;
    setIsFavorited(next);
    if (next) {
      toast.success(t("addedToFavorites", { name }));
    }
  };

  return (
    <>
      <Image
        src={displayUrl}
        alt={name}
        fill
        priority={priority}
        loading={priority ? undefined : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        placeholder="blur"
        blurDataURL={DEFAULT_IMAGE_BLUR_DATA_URL}
        onLoad={() => setIsLoaded(true)}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className={`object-cover transition-all duration-500 group-hover:scale-105 ${
          isLoaded ? "blur-0 scale-100" : "blur-md scale-105"
        }`}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(2,6,23,0.96)_0%,rgba(2,6,23,0.88)_40%,rgba(2,6,23,0.5)_68%,rgba(2,6,23,0.34)_100%)] transition-opacity duration-300"
      />

      <div className="relative z-20 flex items-start justify-between gap-2 p-3.5">
        {isOpenNow ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-success text-white shadow-md backdrop-blur-md border border-white/20">
            <span className="size-1.5 rounded-full bg-white animate-pulse" />
            <span>
              {extractClosingTimeDisplay(todayHoursText)
                ? t("openUntil", {
                    time: extractClosingTimeDisplay(todayHoursText)!,
                  })
                : t("openNow")}
            </span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-950/80 text-white border border-white/20 shadow-md backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-destructive" />
            <span>
              {todayHoursStatus === "paused_or_closed"
                ? t("temporarilyClosed")
                : t("closed")}
            </span>
            {hasOpeningSegments && (
              <span className="text-white/80 font-normal">
                ({formatHoursRangeDisplay(todayHoursText)})
              </span>
            )}
          </span>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={t("favoriteAria")}
            aria-pressed={isFavorited}
            className="min-h-11 min-w-11 rounded-full bg-slate-950/65 hover:bg-slate-950/85 backdrop-blur-md text-white border border-white/20 shadow-md flex items-center justify-center transition cursor-pointer press"
          >
            <Heart
              className={`size-4 transition ${
                isFavorited ? "fill-destructive text-destructive" : "text-white"
              }`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label={t("shareAria")}
            className="min-h-11 min-w-11 rounded-full bg-slate-950/65 hover:bg-slate-950/85 backdrop-blur-md text-white border border-white/20 shadow-md flex items-center justify-center transition cursor-pointer press"
          >
            <Share2 className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}
