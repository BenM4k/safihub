"use client";

import Link from "next/link";
import { CheckCheck, Clock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { formatBukavuDateTime } from "@/lib/format/locale-format";
import { cn } from "@/lib/utils";
import type { NotificationRecord } from "@/dal";

interface NotificationItemCardProps {
  item: NotificationRecord;
  isPending: boolean;
  onMarkAsRead: (id: string) => void;
}

const KNOWN_CHANNELS = new Set(["in_app", "push", "sms", "whatsapp_link"]);

export function NotificationItemCard({
  item,
  isPending,
  onMarkAsRead,
}: NotificationItemCardProps) {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const isUnread = !item.readAt;
  const channelKey = KNOWN_CHANNELS.has(item.channel) ? item.channel : "in_app";

  return (
    <div
      className={cn(
        "p-4 rounded-2xl border transition card-interactive",
        isUnread
          ? "bg-card border-primary/35 shadow-xs"
          : "bg-muted/40 border-border"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
              {t(`channels.${channelKey}` as Parameters<typeof t>[0])}
            </span>
            {isUnread && (
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-destructive inline-block"
              />
            )}
            <span className="text-[11px] text-muted-foreground flex items-center gap-1 ml-auto">
              <Clock className="size-3" aria-hidden="true" />
              {formatBukavuDateTime(item.createdAt, locale)}
            </span>
          </div>

          <h2 className="text-sm font-semibold text-heading">
            {item.title || t("title")}
          </h2>
          <p className="text-xs text-foreground mt-1 leading-relaxed">
            {item.body}
          </p>

          {item.orderId && (
            <div className="mt-2">
              <Link
                href={`/orders/${item.orderId}`}
                className="inline-flex min-h-11 items-center text-xs font-semibold text-primary hover:underline"
              >
                {t("viewOrder")} →
              </Link>
            </div>
          )}
        </div>

        {isUnread && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onMarkAsRead(item.id)}
            disabled={isPending}
            aria-label={t("markAsRead")}
            title={t("markAsRead")}
            className="min-h-11 min-w-11 p-0 text-muted-foreground hover:text-primary hover:bg-muted shrink-0 press"
          >
            <CheckCheck className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
