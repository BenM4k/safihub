import { AccountSkeleton } from "@/components/account/account-skeleton";

export default function AccountLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="h-18 border-b border-border bg-card" />
      <main className="flex-1 py-10 px-4 sm:px-6 max-w-4xl mx-auto w-full">
        <AccountSkeleton />
      </main>
    </div>
  );
}
