import { FaqPageSkeleton } from "@/components/faq/faq-page-skeleton";

export default function FaqLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="h-20 border-b border-border bg-card" />
      <main className="flex-1">
        <FaqPageSkeleton />
      </main>
    </div>
  );
}
