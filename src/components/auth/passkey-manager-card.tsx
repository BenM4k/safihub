"use client";

import { useTranslations } from "next-intl";
import { Fingerprint, Plus, AlertCircle, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { PasskeyDeleteDialog } from "./passkey-delete-dialog";
import { PasskeyList } from "./passkey-list";
import { usePasskeyManager } from "./use-passkey-manager";

/**
 * Allows authenticated users to register, view, and delete WebAuthn passkeys
 * for passwordless sign-in on their device.
 */
export function PasskeyManagerCard() {
  const t = useTranslations("auth.passkey");
  const {
    isSupported,
    passkeys,
    label,
    setLabel,
    isLoading,
    loadFailed,
    isAdding,
    deletingId,
    pendingDelete,
    setPendingDelete,
    error,
    success,
    handleAddPasskey,
    handleConfirmDelete,
  } = usePasskeyManager();

  return (
    <Card className="border-border shadow-xs animate-enter">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <span className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Fingerprint className="size-5" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-base font-bold text-heading">
              {t("managerTitle")}
            </CardTitle>
            <CardDescription className="text-xs">
              {t("managerDesc")}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!isSupported && (
          <Alert>
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertDescription>{t("unsupportedDevice")}</AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert variant="success">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {isSupported && (
          <form onSubmit={handleAddPasskey} className="flex flex-col sm:flex-row gap-2.5">
            <Input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t("namePlaceholder")}
              maxLength={60}
              className="text-base sm:text-sm flex-1"
              aria-label={t("namePlaceholder")}
            />
            <Button
              type="submit"
              variant="primary"
              disabled={isAdding}
              className="min-h-11 gap-2 shrink-0 press"
            >
              {isAdding ? (
                <Spinner className="size-4" aria-label={t("adding")} />
              ) : (
                <Plus className="size-4" aria-hidden="true" />
              )}
              <span>{isAdding ? t("adding") : t("addButton")}</span>
            </Button>
          </form>
        )}

        <PasskeyList
          passkeys={passkeys}
          isLoading={isLoading}
          loadFailed={loadFailed}
          deletingId={deletingId}
          onRequestDelete={setPendingDelete}
        />
      </CardContent>

      <PasskeyDeleteDialog
        passkey={pendingDelete}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={Boolean(deletingId)}
      />
    </Card>
  );
}
