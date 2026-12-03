"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/services/auth/auth-client";
import { getPostPasskeyRedirectAction } from "@/actions/auth.actions";
import { resolveAuthErrorKey } from "@/lib/errors/auth-errors";

interface PasskeyLoginButtonProps {
  onError?: (message: string | null) => void;
  disabled?: boolean;
}

const emptySubscribe = () => () => {};
const getWebAuthnSupported = () =>
  typeof window !== "undefined" &&
  typeof window.PublicKeyCredential !== "undefined";
const getWebAuthnServerSnapshot = () => true;

function getCallbackUrlFromWindow(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  return params.get("callbackUrl") || params.get("next");
}

/**
 * Passkey (WebAuthn/FIDO2) sign-in button with optional Conditional UI autofill.
 * Uses `@better-auth/passkey/client` and resolves role/callback redirects server-side.
 */
export function PasskeyLoginButton({
  onError,
  disabled,
}: PasskeyLoginButtonProps) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const isSupported = useSyncExternalStore(
    emptySubscribe,
    getWebAuthnSupported,
    getWebAuthnServerSnapshot
  );
  const conditionalStartedRef = useRef(false);

  useEffect(() => {
    if (!isSupported || conditionalStartedRef.current) return;

    const pkc = window.PublicKeyCredential;
    if (typeof pkc.isConditionalMediationAvailable !== "function") return;

    let cancelled = false;
    void pkc.isConditionalMediationAvailable().then((available) => {
      if (!available || cancelled || conditionalStartedRef.current) return;
      conditionalStartedRef.current = true;

      void authClient.signIn.passkey({
        autoFill: true,
        fetchOptions: {
          onSuccess: async () => {
            const dest = await getPostPasskeyRedirectAction(getCallbackUrlFromWindow());
            router.replace(dest);
            router.refresh();
          },
        },
      });
    });

    return () => {
      cancelled = true;
    };
  }, [isSupported, router]);

  if (!isSupported) return null;

  async function handlePasskeySignIn() {
    if (isPending || disabled) return;
    onError?.(null);
    setIsPending(true);

    try {
      const result = await authClient.signIn.passkey();
      if (result?.error) {
        const rawCode =
          ("code" in result.error ? result.error.code : undefined) ||
          result.error.message;
        const isCancelled =
          typeof result.error.message === "string" &&
          /cancel|abort|notallowed/i.test(result.error.message);
        if (isCancelled) {
          onError?.(t("passkey.cancelled"));
        } else {
          const key = resolveAuthErrorKey(rawCode, "passkeyFailed");
          onError?.(t(`validation.${key}` as Parameters<typeof t>[0]));
        }
        return;
      }

      const dest = await getPostPasskeyRedirectAction(getCallbackUrlFromWindow());
      router.replace(dest);
      router.refresh();
    } catch {
      onError?.(t("validation.passkeyFailed"));
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="space-y-4 pt-2">
      <div className="relative flex items-center justify-center">
        <div className="w-full border-t border-border" />
        <span className="bg-background px-3 text-xs font-medium text-muted-foreground shrink-0">
          {t("passkey.orDivider")}
        </span>
        <div className="w-full border-t border-border" />
      </div>

      <Button
        type="button"
        variant="outline"
        size="pill"
        disabled={isPending || disabled}
        onClick={handlePasskeySignIn}
        className="w-full min-h-11 gap-2 border-border-strong font-semibold press"
      >
        {isPending ? (
          <>
            <Spinner className="size-4" data-icon="inline-start" />
            <span>{t("passkey.signingIn")}</span>
          </>
        ) : (
          <>
            <Fingerprint className="size-4" aria-hidden="true" />
            <span>{t("passkey.signInButton")}</span>
          </>
        )}
      </Button>
    </div>
  );
}
