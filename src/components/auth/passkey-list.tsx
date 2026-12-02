"use client";

import { useLocale, useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBukavuDate } from "@/lib/format/locale-format";
import type { PasskeyItem } from "./passkey-delete-dialog";

interface PasskeyListProps {
  passkeys: PasskeyItem[];
  isLoading: boolean;
  loadFailed: boolean;
  deletingId: string | null;
  onRequestDelete: (passkey: PasskeyItem) => void;
}

/**
 * Displays the user's registered passkeys with loading shimmer, empty state,
 * and accessible delete triggers.
 */
export function PasskeyList({
  passkeys,
  isLoading,
  loadFailed,
  deletingId,
  onRequestDelete,
}: PasskeyListProps) {
  const t = useTranslations("auth.passkey");
  const locale = useLocale();

  if (isLoading) {
    return <div className="h-16 rounded-xl bg-muted animate-shimmer" />;
  }

  if (loadFailed) {
    return null;
  }

  if (passkeys.length === 0) {
    return <p className="text-xs text-muted-foreground py-2">{t("empty")}</p>;
  }

  return (
    <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
      {passkeys.map((pk) => {
        const displayName = pk.name || t("defaultName");
        return (
          <li
            key={pk.id}
            className="flex items-center justify-between gap-3 px-4 py-3 bg-card"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">
                {displayName}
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
              onClick={() => onRequestDelete(pk)}
              disabled={deletingId === pk.id}
              aria-label={t("deleteAria", { name: displayName })}
              className="min-h-11 min-w-11 text-muted-foreground hover:text-destructive shrink-0"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
