"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { authClient } from "@/services/auth/auth-client";
import type { PasskeyItem } from "./passkey-delete-dialog";
import { resolvePasskeyAddErrorKey } from "./passkey-error";

const emptySubscribe = () => () => {};
const getWebAuthnSupported = () =>
  typeof window !== "undefined" &&
  typeof window.PublicKeyCredential !== "undefined";
const getWebAuthnServerSnapshot = () => true;

/**
 * Manages client-side passkey listing, WebAuthn registration, and deletion
 * state for `PasskeyManagerCard`.
 */
export function usePasskeyManager() {
  const t = useTranslations("auth.passkey");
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

    if (typeof window !== "undefined") {
      if (!window.isSecureContext) {
        setError(t("insecureContext"));
        return;
      }
      if (window.location.hostname === "127.0.0.1") {
        setError(t("useLocalhostHint"));
        return;
      }
    }

    setIsAdding(true);

    try {
      const trimmed = label.trim();
      const res = await authClient.passkey.addPasskey({
        name: trimmed || undefined,
      });
      if (res?.error) {
        console.error("[PasskeyManagerCard] addPasskey failed:", res.error);
        setError(t(resolvePasskeyAddErrorKey(res.error)));
        return;
      }
      if (!res?.data) {
        setError(t("addError"));
        return;
      }
      setLabel("");
      setSuccess(t("addedSuccess"));
      await loadPasskeys();
    } catch (err) {
      console.error("[PasskeyManagerCard] addPasskey exception:", err);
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

  return {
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
  };
}
