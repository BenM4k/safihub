import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { AccountSkeleton } from "@/components/account/account-skeleton";
import { AccountPageHeader } from "@/components/account/account-page-header";

export default function AccountLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SessionNavbar variant="solid" />
      <main className="flex-1 py-10 px-4 sm:px-6 max-w-4xl mx-auto w-full">
        <div className="space-y-8">
          <AccountPageHeader />
          <AccountSkeleton hideHeader />
        </div>
      </main>
      <Footer />
    </div>
  );
}
