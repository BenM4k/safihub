import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { NotificationsSkeleton } from "@/components/notifications/notifications-skeleton";

export default function NotificationsLoading() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <SessionNavbar variant="solid" />
      <main className="flex-1 flex flex-col w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <NotificationsSkeleton />
      </main>
      <Footer />
    </div>
  );
}
