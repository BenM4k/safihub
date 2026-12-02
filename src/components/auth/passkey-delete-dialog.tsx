"use client";

import { useTranslations } from "next-intl";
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

export interface PasskeyItem {
  id: string;
  name?: string | null;
  deviceType?: string | null;
  createdAt?: Date | string | null;
}

interface PasskeyDeleteDialogProps {
  passkey: PasskeyItem | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isDeleting: boolean;
}

/**
 * Confirmation dialog for removing a registered passkey from a user's account.
 */
export function PasskeyDeleteDialog({
  passkey,
  onOpenChange,
  onConfirm,
  isDeleting,
}: PasskeyDeleteDialogProps) {
  const t = useTranslations("auth.passkey");

  if (!passkey) return null;

  const displayName = passkey.name || t("defaultName");

  return (
    <AlertDialog open={Boolean(passkey)} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deleteDialogTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("deleteDialogDesc", { name: displayName })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={isDeleting}>
            {t("confirmDelete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
