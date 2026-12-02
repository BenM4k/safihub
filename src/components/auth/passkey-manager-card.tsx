"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Fingerprint, Plus, Trash2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { PasskeyDeleteDialog, type PasskeyItem } from "./passkey-delete-dialog";
import { authClient } from "@/services/auth/auth-client";
import { formatBukavuDate } from "@/lib/format/locale-format";

const emptySubscribe = () => () => {};
const getWebAuthnSupported = () =>
  typeof window !== "undefined" &&
  typeof window.PublicKeyCredential !== "undefined";
const getWebAuthnServerSnapshot = () => true;

/**
 * Allows authenticated users to register, view, and delete WebAuthn passkeys
 * for passwordless sign-in on their device.
 */
export function PasskeyManagerCard() {
  const t = useTranslations("auth.passkey");
  const locale = useLocale();
  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getWebAuthnSupported,
    getWebAuthnServerSnapshot
  );
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([]);
  const [label, setLabel] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PasskeyItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadPasskeys() {
    setIsLoading(true);
    setLoadFailed(false);
    try {
      const res = await authClient.passkey.listUserPasskeys();
      if (res?.error) {
        setLoadFailed(true);
        setError(t("loadError"));
        return;
      }
      setPasskeys((res?.data as PasskeyItem[] | undefined) ?? []);
    } catch {
      setLoadFailed(true);
      setError(t("loadError"));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    void authClient.passkey
      .listUserPasskeys()
      .then((res) => {
        if (cancelled) return;
        if (res?.error) {
          setLoadFailed(true);
          setError(t("loadError"));
          return;
        }
        setLoadFailed(false);
        setPasskeys((res?.data as PasskeyItem[] | undefined) ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
          setError(t("loadError"));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAddPasskey(e: React.FormEvent) {
    e.preventDefault();
    if (isAdding || !isSupported) return;
    setError(null);
    setSuccess(null);
    setIsAdding(true);

    try {
      const trimmed = label.trim();
      const res = await authClient.passkey.addPasskey({
        name: trimmed || undefined,
      });
      if (res?.error) {
        const isCancelled =
          typeof res.error.message === "string" &&
          /cancel|abort|notallowed/i.test(res.error.message);
        setError(isCancelled ? t("cancelled") : t("addError"));
        return;
      }
      setLabel("");
      setSuccess(t("addedSuccess"));
      await loadPasskeys();
    } catch {
      setError(t("addError"));
    } finally {
      setIsAdding(false);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const targetId = pendingDelete.id;
    setDeletingId(targetId);
    setError(null);
    setSuccess(null);
    try {
      const res = await authClient.passkey.deletePasskey({ id: targetId });
      if (res?.error) {
        setError(t("deleteError"));
        return;
      }
      setPasskeys((prev) => prev.filter((item) => item.id !== targetId));
      setSuccess(t("deletedSuccess"));
      setPendingDelete(null);
    } catch {
      setError(t("deleteError"));
    } finally {
      setDeletingId(null);
    }
  }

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

        {isLoading ? (
          <div className="h-16 rounded-xl bg-muted animate-shimmer" />
        ) : loadFailed ? null : passkeys.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">{t("empty")}</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
            {passkeys.map((pk) => (
              <li
                key={pk.id}
                className="flex items-center justify-between gap-3 px-4 py-3 bg-card"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {pk.name || t("defaultName")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("createdOn", {
                      date: formatBukavuDate(pk.createdAt, locale),
                    })}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setPendingDelete(pk)}
                  disabled={deletingId === pk.id}
                  aria-label={t("deleteAria", {
                    name: pk.name || t("defaultName"),
                  })}
                  className="min-h-11 min-w-11 text-muted-foreground hover:text-destructive shrink-0"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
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
