"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  getUserNotificationsAction,
  markAllNotificationsReadAction,
} from "@/actions/notifications.actions";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { formatBukavuDateTime } from "@/lib/format/locale-format";
import { cn } from "@/lib/utils";
import type { NotificationRecord } from "@/dal";

interface NotificationsInboxWidgetProps {
  initialUnreadCount?: number;
  className?: string;
  buttonClassName?: string;
}

export function NotificationsInboxWidget({
  initialUnreadCount = 0,
  className = "",
  buttonClassName = "",
}: NotificationsInboxWidgetProps) {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleOpenChange = async (nextOpen: boolean) => {
    setIsOpen(nextOpen);
    if (nextOpen) {
      setIsLoading(true);
      const res = await getUserNotificationsAction(5, 0);
      if (res.ok && res.value) {
        setItems(res.value.items);
        setUnreadCount(res.value.unreadCount);
      }
      setIsLoading(false);
    }
  };

  const handleMarkAllRead = () => {
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (res.ok) {
        setUnreadCount(0);
        setItems((prev) =>
          prev.map((item) => ({ ...item, readAt: new Date() }))
        );
      }
    });
  };

  return (
    <div className={cn("relative inline-block", className)}>
      <Popover open={isOpen} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t("title")}
            className={cn(
              "relative min-h-11 min-w-11 p-0 rounded-full press",
              buttonClassName ||
                "text-foreground hover:text-heading hover:bg-muted"
            )}
          >
            <Bell className="size-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground shadow-xs">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={8}
          className="w-80 sm:w-96 rounded-2xl border border-border bg-popover text-popover-foreground p-3 shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-heading">
                {t("title")}
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">
                  {unreadCount} {t("unread")}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleMarkAllRead}
                disabled={isPending}
                className="min-h-9 px-2 text-xs text-primary hover:text-primary press"
              >
                {isPending ? (
                  <Spinner className="size-3" aria-label={t("markAllAsRead")} />
                ) : (
                  <CheckCheck className="size-3" aria-hidden="true" />
                )}
                <span>{t("markAllAsRead")}</span>
              </Button>
            )}
          </div>

          <div className="divide-y divide-border max-h-72 overflow-y-auto my-1">
            {isLoading ? (
              <div className="py-8 flex justify-center text-muted-foreground">
                <Spinner className="size-5" aria-label={t("loadingNotifications")} />
              </div>
            ) : items.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {t("emptyTitle")}
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "py-2.5 px-2 text-left rounded-lg transition",
                    !item.readAt ? "bg-muted/50 font-medium" : "opacity-80"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-heading font-semibold line-clamp-1">
                      {item.title || t("title")}
                    </p>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {formatBukavuDateTime(item.createdAt, locale)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                    {item.body}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-border text-center">
            <Link
              href="/notifications"
              onClick={() => setIsOpen(false)}
              className="inline-flex min-h-11 items-center justify-center px-3 text-xs font-semibold text-primary hover:underline"
            >
              {t("viewAll")} →
            </Link>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
