"use client";

import { useState, useTransition } from "react";
import { CheckCheck, Inbox } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/notifications.actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NotificationItemCard } from "./notification-item-card";
import type { NotificationRecord } from "@/dal";

interface NotificationsViewProps {
  initialItems: NotificationRecord[];
  initialUnreadCount: number;
}

export function NotificationsView({
  initialItems,
  initialUnreadCount,
}: NotificationsViewProps) {
  const t = useTranslations("notifications");
  const [items, setItems] = useState<NotificationRecord[]>(initialItems);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [isPending, startTransition] = useTransition();

  const filteredItems = items.filter((item) =>
    filter === "unread" ? !item.readAt : true
  );

  const handleMarkAsRead = (id: string) => {
    startTransition(async () => {
      const res = await markNotificationReadAction(id);
      if (res.ok && res.value) {
        setItems((prev) =>
          prev.map((it) => (it.id === id ? { ...it, readAt: new Date() } : it))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    });
  };

  const handleMarkAllRead = () => {
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (res.ok) {
        setItems((prev) =>
          prev.map((it) => ({ ...it, readAt: new Date() }))
        );
        setUnreadCount(0);
      }
    });
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col space-y-4 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-heading">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("subtitle")}</p>
        </div>
        {unreadCount > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={isPending}
            className="min-h-11 px-4 gap-2 font-semibold press"
          >
            {isPending ? (
              <Spinner className="size-3.5" aria-label={t("markAllAsRead")} />
            ) : (
              <CheckCheck className="size-3.5 text-primary" aria-hidden="true" />
            )}
            <span>{t("markAllAsRead")}</span>
          </Button>
        )}
      </div>

      {/* Filter tabs */}
      <Tabs
        value={filter}
        onValueChange={(value) => setFilter(value as "all" | "unread")}
        className="w-full"
      >
        <TabsList className="rounded-full bg-muted p-1">
          <TabsTrigger
            value="all"
            className="min-h-10 rounded-full px-4 text-xs font-semibold press"
          >
            {t("all")} ({items.length})
          </TabsTrigger>
          <TabsTrigger
            value="unread"
            className="min-h-10 rounded-full px-4 text-xs font-semibold press"
          >
            {t("unread")} ({unreadCount})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* List / Empty State */}
      <div className="flex-1 flex flex-col space-y-3 pt-1">
        {filteredItems.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center min-h-[calc(100dvh-22rem)] py-12 px-4 text-center">
            <div className="p-8 sm:p-12 text-center bg-card rounded-3xl border border-border shadow-xs max-w-md w-full flex flex-col items-center">
              <div className="size-16 sm:size-20 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mb-5 shadow-2xs">
                <Inbox className="size-8 sm:size-10" aria-hidden="true" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-heading mb-2">
                {filter === "unread" && items.length > 0
                  ? t("noUnreadTitle")
                  : t("emptyTitle")}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-xs leading-relaxed">
                {filter === "unread" && items.length > 0
                  ? t("noUnreadDescription")
                  : t("emptyDescription")}
              </p>
            </div>
          </div>
        ) : (
          filteredItems.map((item) => (
            <NotificationItemCard
              key={item.id}
              item={item}
              isPending={isPending}
              onMarkAsRead={handleMarkAsRead}
            />
          ))
        )}
      </div>
    </div>
  );
}
