"use client";

import { useState } from "react";
import { LocateFixed, MapPin, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DEFAULT_NEARBY_RADIUS_KM,
  latLngSchema,
  type LatLng,
} from "@/lib/validations/location";
import {
  markLocationPromptSeen,
  saveCachedUserCoords,
} from "./location-preferences";

interface LocationPermissionModalProps {
  open: boolean;
  onClose: () => void;
  onLocationResolved: (coords: LatLng) => void;
}

export function LocationPermissionModal({
  open,
  onClose,
  onLocationResolved,
}: LocationPermissionModalProps) {
  const t = useTranslations("mapLocation");
  const [isRequesting, setIsRequesting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleDecline = () => {
    markLocationPromptSeen();
    onClose();
  };

  const handleAllow = () => {
    markLocationPromptSeen();
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setErrorText(t("geoUnsupported"));
      return;
    }

    setIsRequesting(true);
    setErrorText(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        const parsed = latLngSchema.safeParse(coords);
        if (!parsed.success) {
          setIsRequesting(false);
          setErrorText(t("outsideBukavu"));
          return;
        }
        saveCachedUserCoords(coords);
        setIsRequesting(false);
        onClose();
        onLocationResolved(coords);
      },
      () => {
        setIsRequesting(false);
        setErrorText(t("geoDenied"));
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
    );
  };

  if (!open) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleDecline();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="space-y-2">
          <div className="size-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <LocateFixed className="size-5" aria-hidden="true" />
          </div>
          <DialogTitle className="text-base font-black text-heading">
            {t("permissionModalTitle")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            {t("permissionModalDesc", { radiusKm: DEFAULT_NEARBY_RADIUS_KM })}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl bg-muted/40 border border-border/60 p-3 flex items-start gap-2.5 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t("permissionModalPrivacyNote")}</span>
        </div>

        {errorText && (
          <p className="text-xs font-semibold text-destructive">{errorText}</p>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={handleDecline}
            disabled={isRequesting}
            className="w-full sm:w-auto min-h-11 text-xs font-semibold press"
          >
            {t("permissionModalSkip")}
          </Button>
          <Button
            type="button"
            onClick={handleAllow}
            disabled={isRequesting}
            className="w-full sm:w-auto min-h-11 text-xs font-bold gap-1.5 press"
          >
            <MapPin className="size-3.5" aria-hidden="true" />
            <span>
              {isRequesting
                ? t("locating")
                : t("permissionModalAllow", {
                    radiusKm: DEFAULT_NEARBY_RADIUS_KM,
                  })}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
