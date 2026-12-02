"use client";

import { AlertTriangle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatInteger } from "@/lib/format/locale-format";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface PriceChangeModalProps {
  isOpen: boolean;
  details?: Record<string, unknown>;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PriceChangeModal({
  isOpen,
  details,
  onConfirm,
  onCancel,
}: PriceChangeModalProps) {
  const t = useTranslations("checkout");
  const locale = useLocale();

  if (!isOpen) return null;

  const oldPrice = Number(details?.oldPrice || 0);
  const newPrice = Number(details?.newPrice || 0);

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="size-11 rounded-xl bg-warning/10 text-warning flex items-center justify-center mb-2">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>
          <AlertDialogTitle>{t("priceConfirmationNeeded")}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="p-4 rounded-xl bg-muted/50 border border-border text-xs space-y-1 mt-2">
              <p className="text-muted-foreground">
                {t("priceOld", { amount: formatInteger(oldPrice, locale) })}
              </p>
              <p className="text-heading font-bold text-sm">
                {t("priceNew", { amount: formatInteger(newPrice, locale) })}
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>
            {t("cancelPriceChange")}
          </AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            {t("confirmPriceChange")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
