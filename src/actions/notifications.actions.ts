"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { getCurrentUser } from "@/services/auth";
import { resolvePublicErrorKey } from "@/lib/errors/public-error-keys";
import {
  getUserInbox,
  markAsRead,
  markAllAsRead,
} from "@/services/notifications";
import type { NotificationRecord } from "@/dal";

export interface NotificationsActionResult<T> {
  ok: boolean;
  value?: T;
  error?: string;
}

const notificationIdSchema = z.string().uuid();

export async function getUserNotificationsAction(
  limit = 50,
  offset = 0
): Promise<NotificationsActionResult<{ items: NotificationRecord[]; unreadCount: number }>> {
  const tErrors = await getTranslations("errors");
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { ok: false, error: tErrors("unauthorized") };
  }

  const safeLimit =
    Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 50;
  const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;

  const res = await getUserInbox(user.id, safeLimit, safeOffset);
  if (!res.ok) {
    return {
      ok: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  return { ok: true, value: res.value };
}

export async function markNotificationReadAction(
  notificationId: string
): Promise<NotificationsActionResult<boolean>> {
  const tErrors = await getTranslations("errors");
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { ok: false, error: tErrors("unauthorized") };
  }

  const parsedId = notificationIdSchema.safeParse(notificationId);
  if (!parsedId.success) {
    return { ok: false, error: tErrors("invalidInput") };
  }

  const res = await markAsRead(parsedId.data, user.id);
  if (!res.ok) {
    return {
      ok: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  revalidatePath("/notifications");
  return { ok: true, value: res.value };
}

export async function markAllNotificationsReadAction(): Promise<
  NotificationsActionResult<number>
> {
  const tErrors = await getTranslations("errors");
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { ok: false, error: tErrors("unauthorized") };
  }

  const res = await markAllAsRead(user.id);
  if (!res.ok) {
    return {
      ok: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  revalidatePath("/notifications");
  return { ok: true, value: res.value };
}
