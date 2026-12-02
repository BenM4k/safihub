"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { useCartStore } from "@/lib/stores/cart-store";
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

export function SwitchHouseDialog() {
  const t = useTranslations("cart");
  const {
    showSwitchModal,
    houseName: currentHouseName,
    pendingSwitch,
    confirmSwitchHouse,
    cancelSwitchHouse,
  } = useCartStore();

  const isOpen = Boolean(showSwitchModal && pendingSwitch);
  if (!isOpen || !pendingSwitch) return null;

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) cancelSwitchHouse();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="size-11 rounded-xl bg-warning/10 text-warning flex items-center justify-center mb-2">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>
          <AlertDialogTitle>{t("switchWarningTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("switchWarningDesc", {
              currentHouse: currentHouseName || t("currentHouseFallback"),
              newHouse: pendingSwitch.houseName,
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={cancelSwitchHouse}>
            {t("cancelSwitch")}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={confirmSwitchHouse}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {t("confirmSwitch")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
