"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { ExternalLink, X } from "lucide-react";
import type { PhotoWithSignedUrl } from "@/services/storage";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

interface PhotoLightboxProps {
  photo: PhotoWithSignedUrl;
  title: string;
  onClose: () => void;
}

export function PhotoLightbox({ photo, title, onClose }: PhotoLightboxProps) {
  const t = useTranslations("photos");

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-w-lg w-full bg-card border-border rounded-2xl overflow-hidden shadow-2xl p-3 gap-2"
      >
        <div className="flex items-center justify-between gap-2 px-1">
          <DialogTitle className="text-xs font-semibold text-foreground truncate">
            {title}
          </DialogTitle>
          <div className="flex items-center gap-1 shrink-0">
            <a
              href={photo.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-muted-foreground hover:text-primary hover:bg-muted transition press"
              aria-label={t("openInNewTab")}
            >
              <ExternalLink className="size-4" />
            </a>
            <DialogClose asChild>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11 min-w-11 p-0 text-muted-foreground hover:text-foreground press"
                aria-label={t("close")}
              >
                <X className="size-4" />
              </Button>
            </DialogClose>
          </div>
        </div>

        <div className="relative max-h-[75vh] min-h-[200px] flex items-center justify-center bg-muted/60 rounded-xl overflow-hidden p-2">
          <Image
            src={photo.downloadUrl}
            alt={t("photoAlt")}
            width={800}
            height={800}
            unoptimized
            className="max-h-[70vh] w-auto object-contain rounded-lg"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
