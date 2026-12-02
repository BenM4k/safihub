import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/services/auth";
import { getUserInbox } from "@/services/notifications";
import { NotificationsView } from "@/components/notifications/notifications-view";
import { NotificationsSkeleton } from "@/components/notifications/notifications-skeleton";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { constructMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notifications");
  return constructMetadata({
    title: t("title"),
    description: t("metaDescription"),
    noIndex: true,
  });
}

async function NotificationsContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/notifications");
  }

  const inboxRes = await getUserInbox(user.id, 50, 0);
  const items = inboxRes.ok ? inboxRes.value.items : [];
  const unreadCount = inboxRes.ok ? inboxRes.value.unreadCount : 0;

  return (
    <NotificationsView
      initialItems={items}
      initialUnreadCount={unreadCount}
    />
  );
}

export default function NotificationsPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <Suspense fallback={<NotificationsSkeleton />}>
          <NotificationsContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
